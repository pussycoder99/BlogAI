'use strict';

require('dotenv').config();
const cron = require('node-cron');
const axios = require('axios');
const { Client, Databases, Query } = require('node-appwrite');

// ─── Appwrite server-side client ────────────────────────────────────────────
const appwriteClient = new Client()
    .setEndpoint('https://tool1.snbdhost.com/v1')
    .setProject('69a618170019fd5f125d')
    .setKey(process.env.APPWRITE_API_KEY);

const databases = new Databases(appwriteClient);

const DATABASE_ID = 'blogai_db';
const USERS_COLLECTION_ID = 'users';

// ─── Helpers ─────────────────────────────────────────────────────────────────
function getWpAuthHeader(username, password) {
    return { Authorization: `Basic ${Buffer.from(`${username}:${password}`).toString('base64')}` };
}

function normalizeUrl(url) {
    let u = (url || '').trim().replace(/\/+$/, '');
    if (!/^https?:\/\//i.test(u)) u = `https://${u}`;
    return u;
}

/** Pick N random items from an array without repeating */
function pickRandom(arr, n) {
    const shuffled = [...arr].sort(() => 0.5 - Math.random());
    return shuffled.slice(0, n);
}

/** Generate N random times spread throughout the day (between 07:00 and 23:00 UTC) */
function generateRandomTimes(count) {
    const times = [];
    const minHour = 7;
    const maxHour = 23;
    const totalMinutes = (maxHour - minHour) * 60;

    for (let i = 0; i < count; i++) {
        const randMin = Math.floor(Math.random() * totalMinutes);
        const hour = minHour + Math.floor(randMin / 60);
        const minute = randMin % 60;
        times.push({ hour, minute });
    }

    // Sort chronologically
    times.sort((a, b) => a.hour * 60 + a.minute - (b.hour * 60 + b.minute));
    return times;
}

/** Build an ISO timestamp for today at a given hour:minute UTC */
function todayAtUTC(hour, minute) {
    const now = new Date();
    return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), hour, minute, 0)).toISOString();
}

// ─── AI content generation ────────────────────────────────────────────────────
async function callAI(prompt, userConfig) {
    const { aiProvider, geminiApiKey, openRouterApiKey, openRouterModel, deepseekApiKey } = userConfig;

    if (aiProvider === 'gemini') {
        const { GoogleGenerativeAI } = require('@google/generative-ai');
        const genAI = new GoogleGenerativeAI(geminiApiKey);
        const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });
        const result = await model.generateContent(prompt);
        return result.response.text().trim();
    }

    if (aiProvider === 'openrouter') {
        const response = await axios.post(
            'https://openrouter.ai/api/v1/chat/completions',
            { model: openRouterModel || 'openrouter/auto', messages: [{ role: 'user', content: prompt }] },
            { headers: { Authorization: `Bearer ${openRouterApiKey}`, 'Content-Type': 'application/json' } }
        );
        return response.data.choices[0].message.content.trim();
    }

    if (aiProvider === 'deepseek') {
        const response = await axios.post(
            'https://api.deepseek.com/v1/chat/completions',
            { model: 'deepseek-chat', messages: [{ role: 'user', content: prompt }] },
            { headers: { Authorization: `Bearer ${deepseekApiKey}`, 'Content-Type': 'application/json' } }
        );
        return response.data.choices[0].message.content.trim();
    }

    throw new Error(`Unknown AI provider: ${aiProvider}`);
}

async function generateTopics(userConfig, count = 5) {
    const { wpUrl, wpUsername, wpAppPassword } = userConfig;

    // Fetch recent post titles to avoid duplication
    let recentTitles = [];
    try {
        const url = normalizeUrl(wpUrl);
        const headers = getWpAuthHeader(wpUsername, wpAppPassword);
        const resp = await axios.get(`${url}/wp-json/wp/v2/posts?per_page=20&status=publish`, { headers });
        recentTitles = resp.data.map(p => p.title?.rendered || '');
    } catch (_) { /* ignore */ }

    const prompt = `You are a professional content strategist for a web hosting / web services brand.
Generate exactly ${count} unique, SEO-friendly blog article titles that have NOT been covered recently.
Recent titles to avoid: ${recentTitles.join('; ') || 'none'}.
Respond with ONLY the titles, one per line. No numbering, no bullets, no extra text.`;

    const raw = await callAI(prompt, userConfig);
    return raw.split('\n').map(t => t.trim()).filter(Boolean).slice(0, count);
}

async function generateFullArticle(topic, outboundLinks, userConfig) {
    const linksToEmbed = pickRandom(outboundLinks, Math.min(3, outboundLinks.length));
    const linkInstructions = linksToEmbed.length
        ? `Naturally embed these outbound links within the article where contextually relevant:\n${linksToEmbed.map(l => `- ${l}`).join('\n')}`
        : '';

    const prompt = `Write a comprehensive, SEO-optimised blog article with the title: "${topic}".

Requirements:
- At least 800 words.
- Use proper HTML formatting: <h2>, <h3>, <p>, <ul>/<li> tags. Do NOT add <html>, <head>, or <body> tags.
- IMPORTANT: DO NOT start the article with an <h1> tag or repeat the main title. The blog platform already displays the title automatically. Begin directly with the introduction paragraph.
- Include an engaging introduction and a clear conclusion.
- Write in a friendly, professional tone suitable for a web hosting / web services audience.
${linkInstructions}

Return ONLY the HTML content of the article body.`;

    return callAI(prompt, userConfig);
}

// ─── WordPress publish ────────────────────────────────────────────────────────
async function publishToWordPress(title, htmlContent, userConfig) {
    const { wpUrl, wpUsername, wpAppPassword } = userConfig;
    const url = normalizeUrl(wpUrl);
    const headers = getWpAuthHeader(wpUsername, wpAppPassword);

    const wrappedContent = `<div class="ai-generated-post" style="overflow-wrap:break-word;word-wrap:break-word;word-break:break-word;">\n${htmlContent}\n</div>`;

    const response = await axios.post(
        `${url}/wp-json/wp/v2/posts`,
        { title, content: wrappedContent, status: 'publish' },
        { headers }
    );

    return response.data;
}

// ─── Schedule persistence ─────────────────────────────────────────────────────
async function updateScheduleInAppwrite(userDocId, schedule) {
    try {
        await databases.updateDocument(DATABASE_ID, USERS_COLLECTION_ID, userDocId, {
            automationSchedule: JSON.stringify(schedule)
        });
    } catch (err) {
        console.error('[CronService] Failed to persist schedule:', err.message);
    }
}

// ─── Core automation runner ────────────────────────────────────────────────────
async function runSinglePost(user, scheduleItem, fullSchedule) {
    const links = Array.isArray(user.outboundLinks)
        ? user.outboundLinks
        : (user.outboundLinks || '').split('\n').map(l => l.trim()).filter(Boolean);

    // Mark as "doing"
    scheduleItem.status = 'doing';
    await updateScheduleInAppwrite(user.$id, fullSchedule);

    try {
        console.log(`[CronService]   📝 Generating article: "${scheduleItem.topic}"`);
        let htmlContent = await generateFullArticle(scheduleItem.topic, links, user);

        // Strip any <h1> tags from the generated content (as the post title handles the main H1)
        // Also strip an immediate <h2> if it matches the topic exactly to prevent double titles
        htmlContent = htmlContent.replace(/<h1[^>]*>.*?<\/h1>/gi, '').trim();
        const firstH2Match = htmlContent.match(/^<h2[^>]*>(.*?)<\/h2>/i);
        if (firstH2Match) {
            const h2Text = firstH2Match[1].replace(/<[^>]+>/g, '').trim().toLowerCase();
            if (scheduleItem.topic.toLowerCase().includes(h2Text)) {
                htmlContent = htmlContent.substring(firstH2Match[0].length).trim();
            }
        }

        console.log(`[CronService]   📤 Publishing to WordPress...`);
        const post = await publishToWordPress(scheduleItem.topic, htmlContent, user);

        scheduleItem.status = 'completed';
        scheduleItem.wpPostId = post.id;
        scheduleItem.wpLink = post.link;
        scheduleItem.completedAt = new Date().toISOString();
        console.log(`[CronService]   ✅ Published post #${post.id}: "${scheduleItem.topic}"`);
    } catch (err) {
        scheduleItem.status = 'failed';
        scheduleItem.error = err.message;
        console.error(`[CronService]   ❌ Failed: "${scheduleItem.topic}" — ${err.message}`);
    }

    await updateScheduleInAppwrite(user.$id, fullSchedule);
}

async function runDailyAutomation() {
    console.log('[CronService] ⏰ Daily automation triggered at', new Date().toISOString());

    let users;
    try {
        const response = await databases.listDocuments(DATABASE_ID, USERS_COLLECTION_ID, [
            Query.equal('automationEnabled', true)
        ]);
        users = response.documents;
    } catch (err) {
        console.error('[CronService] Failed to fetch users from Appwrite:', err.message);
        return;
    }

    if (!users || users.length === 0) {
        console.log('[CronService] No users with automation enabled.');
        return;
    }

    console.log(`[CronService] Found ${users.length} user(s) with automation enabled.`);

    for (const user of users) {
        const POSTS_PER_DAY = 5;

        try {
            // 1. Generate all topics at once
            console.log(`[CronService] Generating ${POSTS_PER_DAY} topics for user ${user.userId}...`);
            const topics = await generateTopics(user, POSTS_PER_DAY);

            // 2. Generate random posting times spread throughout the day
            const times = generateRandomTimes(POSTS_PER_DAY);

            // 3. Build the schedule
            const todayStr = new Date().toISOString().slice(0, 10); // yyyy-mm-dd
            const schedule = topics.map((topic, i) => ({
                id: `${todayStr}-${i}`,
                date: todayStr,
                scheduledTime: todayAtUTC(times[i].hour, times[i].minute),
                topic: topic,
                status: 'planned', // planned → doing → completed / failed
                wpPostId: null,
                wpLink: null,
                completedAt: null,
                error: null
            }));

            console.log(`[CronService] Schedule for ${todayStr}:`);
            schedule.forEach(s => {
                const t = new Date(s.scheduledTime);
                console.log(`  • ${t.getUTCHours().toString().padStart(2, '0')}:${t.getUTCMinutes().toString().padStart(2, '0')} UTC — ${s.topic}`);
            });

            // 4. Save initial schedule to Appwrite
            await updateScheduleInAppwrite(user.$id, schedule);

            // 5. Schedule each post at its random time via setTimeout
            const now = Date.now();
            for (let i = 0; i < schedule.length; i++) {
                const postTime = new Date(schedule[i].scheduledTime).getTime();
                let delay = postTime - now;

                // If the time is in the past (e.g., manual trigger after 07:00), run immediately with a small stagger
                if (delay < 0) delay = i * 30000; // 30s apart

                setTimeout(() => runSinglePost(user, schedule[i], schedule), delay);
            }

            console.log(`[CronService] ✅ All ${POSTS_PER_DAY} posts queued for user ${user.userId}.`);

        } catch (err) {
            console.error(`[CronService] ❌ Failed to set up automation for user ${user.userId}:`, err.message);
        }
    }
}

// ─── Expose API routes for frontend ──────────────────────────────────────────
let cronJob = null;

function startCronService(app) {
    if (!process.env.APPWRITE_API_KEY) {
        console.warn('[CronService] ⚠️  APPWRITE_API_KEY not set. Automation cron will NOT start.');
        console.warn('[CronService]    Add APPWRITE_API_KEY to your server/.env file to enable automated publishing.');
        return;
    }

    // Schedule: runs once at 06:00 UTC every day.
    cronJob = cron.schedule('0 6 * * *', runDailyAutomation, {
        scheduled: true,
        timezone: 'UTC'
    });

    console.log('[CronService] ✅ Daily automation cron scheduled (06:00 UTC).');

    // Expose routes
    if (app) {
        // Manual trigger for testing
        app.post('/api/automation/trigger', async (req, res) => {
            console.log('[CronService] 🔧 Manual trigger via /api/automation/trigger');
            runDailyAutomation().catch(console.error);
            res.json({ success: true, message: 'Automation triggered manually. Check server logs.' });
        });

        // Get current schedule for a user (used by frontend)
        app.post('/api/automation/schedule', async (req, res) => {
            const { userId } = req.body;
            if (!userId) return res.status(400).json({ error: 'userId required' });
            try {
                const response = await databases.listDocuments(DATABASE_ID, USERS_COLLECTION_ID, [
                    Query.equal('userId', userId)
                ]);
                if (response.documents.length === 0) return res.json({ schedule: [] });
                const raw = response.documents[0].automationSchedule || '[]';
                res.json({ schedule: JSON.parse(raw) });
            } catch (err) {
                console.error('[CronService] Schedule fetch error:', err.message);
                res.status(500).json({ error: 'Failed to fetch schedule' });
            }
        });
    }
}

module.exports = { startCronService, runDailyAutomation };
