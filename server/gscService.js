'use strict';

require('dotenv').config();
const { google } = require('googleapis');
const { Client, Databases } = require('node-appwrite');

const appwriteClient = new Client()
    .setEndpoint('https://tool1.snbdhost.com/v1')
    .setProject('69a618170019fd5f125d')
    .setKey(process.env.APPWRITE_API_KEY);

const databases = new Databases(appwriteClient);
const DATABASE_ID = 'blogai_db';
const USERS_COLLECTION_ID = 'users';

const oauth2Client = new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    process.env.GOOGLE_REDIRECT_URI || 'http://localhost:5001/api/gsc/callback'
);

const scopes = [
    'https://www.googleapis.com/auth/webmasters.readonly'
];

let cache = {}; // Simple in-memory cache

async function updateGscTokensInAppwrite(userId, tokens) {
    try {
        const response = await databases.listDocuments(DATABASE_ID, USERS_COLLECTION_ID, [
            `equal("userId", "${userId}")`
        ]);

        if (response.documents.length > 0) {
            const userDocId = response.documents[0].$id;
            await databases.updateDocument(DATABASE_ID, USERS_COLLECTION_ID, userDocId, {
                gscTokens: JSON.stringify(tokens)
            });
        }
    } catch (err) {
        console.error('[GSC Service] Failed to persist tokens:', err.message);
    }
}

function startGscService(app) {
    if (!process.env.GOOGLE_CLIENT_ID || !process.env.GOOGLE_CLIENT_SECRET) {
        console.warn('[GSC Service] ⚠️ GOOGLE_CLIENT_ID or GOOGLE_CLIENT_SECRET not set. GSC integration will NOT work.');
        return;
    }

    // 1. Generate Auth URL
    app.get('/api/gsc/auth-url', (req, res) => {
        const { userId } = req.query;
        if (!userId) return res.status(400).json({ error: 'userId is required' });

        const url = oauth2Client.generateAuthUrl({
            access_type: 'offline',
            scope: scopes,
            prompt: 'consent', // Force to get refresh token
            state: userId // pass userId as state
        });
        res.json({ url });
    });

    // 2. OAuth Callback
    app.get('/api/gsc/callback', async (req, res) => {
        const { code, state: userId } = req.query;

        if (!code || !userId) {
            return res.status(400).send('Missing code or state (userId).');
        }

        try {
            const { tokens } = await oauth2Client.getToken(code);
            await updateGscTokensInAppwrite(userId, tokens);

            // Redirect back to frontend SEO page
            res.redirect('http://localhost:5173/seo?success=true');
        } catch (error) {
            console.error('[GSC Service] Error exchanging code for tokens:', error);
            res.redirect('http://localhost:5173/seo?error=auth_failed');
        }
    });

    // Helper to get authenticated client
    const getAuthenticatedClient = (tokens) => {
        const client = new google.auth.OAuth2(
            process.env.GOOGLE_CLIENT_ID,
            process.env.GOOGLE_CLIENT_SECRET,
            process.env.GOOGLE_REDIRECT_URI || 'http://localhost:5001/api/gsc/callback'
        );
        client.setCredentials(tokens);
        return google.webmasters({ version: 'v3', auth: client });
    };

    // 3. Get Verified Properties
    app.post('/api/gsc/properties', async (req, res) => {
        const { tokens } = req.body;
        if (!tokens) return res.status(400).json({ error: 'GSC tokens are required.' });

        try {
            const webmasters = getAuthenticatedClient(tokens);
            const response = await webmasters.sites.list();
            res.json({ sites: response.data.siteEntry || [] });
        } catch (error) {
            console.error('[GSC Service] Error fetching properties:', error);
            res.status(500).json({ error: 'Failed to fetch properties' });
        }
    });

    // 4. Get Search Analytics
    app.post('/api/gsc/analytics', async (req, res) => {
        const { tokens, siteUrl, days = 30 } = req.body;
        if (!tokens || !siteUrl) return res.status(400).json({ error: 'Tokens and siteUrl are required.' });

        const cacheKey = `${siteUrl}_${days}`;
        if (cache[cacheKey] && Date.now() - cache[cacheKey].timestamp < 1000 * 60 * 60) { // 1 hr cache
            return res.json(cache[cacheKey].data);
        }

        try {
            const webmasters = getAuthenticatedClient(tokens);
            const endDate = new Date().toISOString().split('T')[0];
            const startDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

            // Overall stats
            const overallResponse = await webmasters.searchanalytics.query({
                siteUrl,
                requestBody: {
                    startDate,
                    endDate,
                    dimensions: ['date']
                }
            });

            // Top queries
            const queriesResponse = await webmasters.searchanalytics.query({
                siteUrl,
                requestBody: {
                    startDate,
                    endDate,
                    dimensions: ['query'],
                    rowLimit: 10
                }
            });

            // Top pages
            const pagesResponse = await webmasters.searchanalytics.query({
                siteUrl,
                requestBody: {
                    startDate,
                    endDate,
                    dimensions: ['page'],
                    rowLimit: 10
                }
            });

            const rows = overallResponse.data.rows || [];
            let totalClicks = 0;
            let totalImpressions = 0;
            let totalPosition = 0;

            rows.forEach(r => {
                totalClicks += r.clicks;
                totalImpressions += r.impressions;
                totalPosition += r.position * r.impressions;
            });

            const avgCtr = totalImpressions > 0 ? (totalClicks / totalImpressions) * 100 : 0;
            const avgPosition = totalImpressions > 0 ? (totalPosition / totalImpressions) : 0;

            const result = {
                totals: { clicks: totalClicks, impressions: totalImpressions, ctr: avgCtr, position: avgPosition },
                daily: rows,
                queries: queriesResponse.data.rows || [],
                pages: pagesResponse.data.rows || []
            };

            cache[cacheKey] = { timestamp: Date.now(), data: result };
            res.json(result);

        } catch (error) {
            console.error('[GSC Service] Error fetching analytics:', error);
            res.status(500).json({ error: 'Failed to fetch analytics' });
        }
    });
}

module.exports = { startGscService };
