require('dotenv').config();
const express = require('express');
const cors = require('cors');
const axios = require('axios');
const aiService = require('./aiService');
const { startCronService } = require('./cronService');
const { startGscService } = require('./gscService');
const app = express();
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ limit: '10mb', extended: true }));

const PORT = process.env.PORT || 5001;

// ---------- Setup / Config Endpoints ----------

// Check if user has configured their account
// This now just returns true if called (config is checked client-side)
app.get('/api/config/status', (req, res) => {
    res.json({ configured: true });
});

// Test WordPress connection - receives config from client
app.post('/api/config/test-wp', async (req, res) => {
    const { wpUrl, wpUsername, wpAppPassword } = req.body;

    if (!wpUrl || !wpUsername || !wpAppPassword) {
        return res.status(400).json({ success: false, error: 'WordPress credentials required' });
    }

    try {
        let url = wpUrl.trim().replace(/\/+$/, '');
        if (!/^https?:\/\//i.test(url)) url = `https://${url}`;

        const creds = `${wpUsername}:${wpAppPassword}`;
        const headers = { Authorization: `Basic ${Buffer.from(creds).toString('base64')}` };
        const response = await axios.get(`${url}/wp-json/wp/v2/users/me`, { headers });
        res.json({ success: true, siteName: url, user: response.data.name });
    } catch (err) {
        res.status(400).json({ success: false, error: err.response?.data?.message || 'Could not connect to WordPress.' });
    }
});

// Test AI connection - receives config from client
app.post('/api/config/test-ai', async (req, res) => {
    const { aiProvider, geminiApiKey, openRouterApiKey, openRouterModel, deepseekApiKey } = req.body;

    try {
        if (aiProvider === 'deepseek') {
            if (!deepseekApiKey) {
                return res.status(400).json({ success: false, error: 'DeepSeek API key is required' });
            }
            const deepSeekService = require('./deepSeekService');
            const result = await deepSeekService.testConnection(deepseekApiKey);
            return res.json({ success: true, message: `DeepSeek connection successful! Model: ${result.model}` });
        }

        if (aiProvider === 'openrouter') {
            const apiKey = openRouterApiKey;
            const model = openRouterModel || 'openrouter/free';

            if (!apiKey) {
                return res.status(400).json({ success: false, error: 'OpenRouter API key is required' });
            }

            const { testConnection } = require('./openRouterService');
            const result = await testConnection(apiKey, model);
            return res.json({ success: true, message: `OpenRouter connection successful! Model: ${result.model}` });
        }

        if (aiProvider === 'gemini') {
            if (!geminiApiKey) {
                return res.status(400).json({ success: false, error: 'Gemini API key is required' });
            }

            const { GoogleGenerativeAI } = require('@google/generative-ai');
            const tempGenAI = new GoogleGenerativeAI(geminiApiKey);
            const tempModel = tempGenAI.getGenerativeModel({ model: "gemini-flash-latest" });
            await tempModel.generateContent("test");
            return res.json({ success: true, message: "AI Connection Successful! Model 'gemini-flash-latest' is responsive." });
        }

        return res.status(400).json({ success: false, error: 'No active AI provider selected.' });
    } catch (err) {
        console.error('AI Test Error:', err);
        res.status(400).json({
            success: false,
            error: err.message
        });
    }
});

// Save configuration - now just returns success (saving is done client-side via Appwrite)
app.post('/api/config/save', (req, res) => {
    res.json({ success: true, message: 'Configuration saved to Appwrite' });
});

// Helper to get WP Auth Header from request body
const getAuthHeader = (wpUsername, wpAppPassword) => {
    const creds = `${wpUsername}:${wpAppPassword}`;
    return { Authorization: `Basic ${Buffer.from(creds).toString('base64')}` };
};

// WP API Base URL from request body
const getWpApiUrl = (wpUrl) => `${wpUrl}/wp-json/wp/v2`;

// Helper to extract config from request body (supports both flat and nested config)
const extractConfig = (body) => {
    // If config is provided as nested object, use it
    if (body.config && typeof body.config === 'object') {
        return body.config;
    }
    // Otherwise use the body itself (backward compatibility)
    return body;
};

// Fetch recent activity for analysis - receives config from client
app.post('/api/wp/activity', async (req, res) => {
    const config = extractConfig(req.body);
    const { wpUrl, wpUsername, wpAppPassword } = config;

    if (!wpUrl || !wpUsername || !wpAppPassword) {
        return res.status(400).json({ error: 'WordPress credentials required' });
    }

    try {
        let url = wpUrl.trim().replace(/\/+$/, '');
        if (!/^https?:\/\//i.test(url)) url = `https://${url}`;

        const headers = getAuthHeader(wpUsername, wpAppPassword);
        const apiUrl = `${url}/wp-json/wp/v2`;

        const [posts, pages, categories, tags] = await Promise.all([
            axios.get(`${apiUrl}/posts?per_page=20`, { headers }).catch(() => ({ data: [] })),
            axios.get(`${apiUrl}/pages?per_page=5`, { headers }).catch(() => ({ data: [] })),
            axios.get(`${apiUrl}/categories?per_page=100`, { headers }).catch(() => ({ data: [] })),
            axios.get(`${apiUrl}/tags?per_page=100`, { headers }).catch(() => ({ data: [] }))
        ]);

        res.json({
            posts: posts.data,
            pages: pages.data,
            categories: categories.data,
            tags: tags.data
        });
    } catch (error) {
        console.error('WP API Error:', error.response?.data || error.message);
        res.status(500).json({ error: 'Failed to fetch WordPress activity' });
    }
});

// Generate ideas based on activity - receives AI config from client
app.post('/api/ai/suggest-ideas', async (req, res) => {
    const config = extractConfig(req.body);
    const { activity } = req.body;
    const aiProvider = config.aiProvider || req.body.aiProvider;
    const geminiApiKey = config.geminiApiKey || req.body.geminiApiKey;
    const openRouterApiKey = config.openRouterApiKey || req.body.openRouterApiKey;
    const openRouterModel = config.openRouterModel || req.body.openRouterModel;
    const deepseekApiKey = config.deepseekApiKey || req.body.deepseekApiKey;

    const requestConfig = {
        aiProvider: aiProvider || config.aiProvider,
        geminiApiKey: geminiApiKey || config.geminiApiKey,
        openRouterApiKey: openRouterApiKey || config.openRouterApiKey,
        openRouterModel: openRouterModel || config.openRouterModel,
        deepseekApiKey: deepseekApiKey || config.deepseekApiKey
    };

    try {
        // Set the config for this request
        if (requestConfig.aiProvider === 'deepseek') {
            process.env.DEEPSEEK_API_KEY = requestConfig.deepseekApiKey;
            process.env.AI_PROVIDER = 'deepseek';
        } else if (requestConfig.aiProvider === 'openrouter') {
            process.env.OPENROUTER_API_KEY = requestConfig.openRouterApiKey;
            process.env.OPENROUTER_MODEL = requestConfig.openRouterModel || 'openrouter/free';
            process.env.AI_PROVIDER = 'openrouter';
        } else if (requestConfig.aiProvider === 'gemini') {
            process.env.GEMINI_API_KEY = requestConfig.geminiApiKey;
            process.env.AI_PROVIDER = 'gemini';
        } else {
            return res.status(400).json({ error: 'No active AI Provider chosen or enabled' });
        }

        const suggestions = await aiService.analyzeActivity(activity, requestConfig);
        res.json({ suggestions });
    } catch (error) {
        res.status(500).json({ error: 'Failed to generate ideas' });
    }
});

app.post('/api/ai/refine-idea', async (req, res) => {
    const config = extractConfig(req.body);
    const { customIdea, activity } = req.body;
    const aiProvider = config.aiProvider || req.body.aiProvider;
    const geminiApiKey = config.geminiApiKey || req.body.geminiApiKey;
    const openRouterApiKey = config.openRouterApiKey || req.body.openRouterApiKey;
    const openRouterModel = config.openRouterModel || req.body.openRouterModel;
    const deepseekApiKey = config.deepseekApiKey || req.body.deepseekApiKey;

    const requestConfig = {
        aiProvider: aiProvider || config.aiProvider,
        geminiApiKey: geminiApiKey || config.geminiApiKey,
        openRouterApiKey: openRouterApiKey || config.openRouterApiKey,
        openRouterModel: openRouterModel || config.openRouterModel,
        deepseekApiKey: deepseekApiKey || config.deepseekApiKey
    };

    try {
        if (requestConfig.aiProvider === 'deepseek') {
            process.env.DEEPSEEK_API_KEY = requestConfig.deepseekApiKey;
            process.env.AI_PROVIDER = 'deepseek';
        } else if (requestConfig.aiProvider === 'openrouter') {
            process.env.OPENROUTER_API_KEY = requestConfig.openRouterApiKey;
            process.env.OPENROUTER_MODEL = requestConfig.openRouterModel || 'openrouter/free';
            process.env.AI_PROVIDER = 'openrouter';
        } else if (requestConfig.aiProvider === 'gemini') {
            process.env.GEMINI_API_KEY = requestConfig.geminiApiKey;
            process.env.AI_PROVIDER = 'gemini';
        } else {
            return res.status(400).json({ error: 'No active AI Provider chosen or enabled' });
        }

        const refinedSuggestion = await aiService.refineCustomIdea(customIdea, activity, requestConfig);
        res.json({ suggestion: refinedSuggestion });
    } catch (error) {
        res.status(500).json({ error: 'Failed to refine idea' });
    }
});

// Generate full blog post
app.post('/api/ai/generate-content', async (req, res) => {
    const config = extractConfig(req.body);
    const { idea, config: contentConfig, activityContext, links } = req.body;

    // Editor.jsx passes config inside the payload nested config object: { config: { ...userConfig } }
    const mergedConfig = contentConfig || config;

    const aiProvider = mergedConfig.aiProvider || req.body.aiProvider;
    const geminiApiKey = mergedConfig.geminiApiKey || req.body.geminiApiKey;
    const openRouterApiKey = mergedConfig.openRouterApiKey || req.body.openRouterApiKey;
    const openRouterModel = mergedConfig.openRouterModel || req.body.openRouterModel;
    const deepseekApiKey = mergedConfig.deepseekApiKey || req.body.deepseekApiKey;

    const requestConfig = {
        ...contentConfig,
        aiProvider: aiProvider || config.aiProvider,
        geminiApiKey: geminiApiKey || config.geminiApiKey,
        openRouterApiKey: openRouterApiKey || config.openRouterApiKey,
        openRouterModel: openRouterModel || config.openRouterModel,
        deepseekApiKey: deepseekApiKey || config.deepseekApiKey
    };

    try {
        if (requestConfig.aiProvider === 'deepseek') {
            process.env.DEEPSEEK_API_KEY = requestConfig.deepseekApiKey;
            process.env.AI_PROVIDER = 'deepseek';
        } else if (requestConfig.aiProvider === 'openrouter') {
            process.env.OPENROUTER_API_KEY = requestConfig.openRouterApiKey;
            process.env.OPENROUTER_MODEL = requestConfig.openRouterModel || 'openrouter/free';
            process.env.AI_PROVIDER = 'openrouter';
        } else if (requestConfig.aiProvider === 'gemini') {
            process.env.GEMINI_API_KEY = requestConfig.geminiApiKey;
            process.env.AI_PROVIDER = 'gemini';
        } else {
            return res.status(400).json({ error: 'No active AI Provider chosen or enabled' });
        }

        const content = await aiService.generateBlogPost(idea, requestConfig, activityContext || [], links || {});
        res.json(content);
    } catch (error) {
        res.status(500).json({ error: 'Failed to generate content' });
    }
});

// Search WordPress posts for internal linking
app.post('/api/wp/posts/search', async (req, res) => {
    const config = extractConfig(req.body);
    const { q, wpUrl, wpUsername, wpAppPassword } = { ...req.body, ...config };

    if (!wpUrl || !wpUsername || !wpAppPassword) {
        return res.status(400).json({ error: 'WordPress credentials required' });
    }

    if (!q) {
        return res.status(400).json({ error: 'Search query required' });
    }

    try {
        let url = wpUrl.trim().replace(/\/+$/, '');
        if (!/^https?:\/\//i.test(url)) url = `https://${url}`;

        const headers = getAuthHeader(wpUsername, wpAppPassword);
        const response = await axios.get(`${url}/wp-json/wp/v2/posts?search=${encodeURIComponent(q)}&per_page=10`, { headers });
        res.json(response.data.map(p => ({
            id: p.id,
            title: p.title?.rendered || p.title,
            url: p.link,
            slug: p.slug
        })));
    } catch (error) {
        console.error('WP Search Error:', error.response?.data || error.message);
        res.status(500).json({ error: 'Failed to search posts' });
    }
});

// Get all posts for internal linking
app.post('/api/wp/posts/all', async (req, res) => {
    const config = extractConfig(req.body);
    const { wpUrl, wpUsername, wpAppPassword } = { ...req.body, ...config };

    if (!wpUrl || !wpUsername || !wpAppPassword) {
        return res.status(400).json({ error: 'WordPress credentials required' });
    }

    try {
        let url = wpUrl.trim().replace(/\/+$/, '');
        if (!/^https?:\/\//i.test(url)) url = `https://${url}`;

        const headers = getAuthHeader(wpUsername, wpAppPassword);
        const searchStatus = req.body.status || 'publish,future,draft';
        const response = await axios.get(`${url}/wp-json/wp/v2/posts?per_page=100&status=${searchStatus}`, { headers });
        res.json(response.data);
    } catch (error) {
        console.error('WP Posts Error:', error.response?.data || error.message);
        res.status(500).json({ error: 'Failed to fetch posts' });
    }
});

// Get single post details
app.post('/api/wp/posts/:id', async (req, res) => {
    const config = extractConfig(req.body);
    const { wpUrl, wpUsername, wpAppPassword } = config;
    const { id } = req.params;

    if (!wpUrl || !wpUsername || !wpAppPassword) {
        return res.status(400).json({ error: 'WordPress credentials required' });
    }

    try {
        let url = wpUrl.trim().replace(/\/+$/, '');
        if (!/^https?:\/\//i.test(url)) url = `https://${url}`;

        const headers = getAuthHeader(wpUsername, wpAppPassword);
        const apiUrl = `${url}/wp-json/wp/v2`;

        const response = await axios.get(`${apiUrl}/posts/${id}?_embed`, { headers });
        res.json(response.data);
    } catch (error) {
        console.error('WP Single Post Error:', error.response?.data || error.message);
        res.status(500).json({ error: 'Failed to fetch WordPress post' });
    }
});

// AI Suggest internal links based on topic
app.post('/api/ai/suggest-internal-links', async (req, res) => {
    const config = extractConfig(req.body);
    const { topic, wpUrl, wpUsername, wpAppPassword, aiProvider, geminiApiKey, openRouterApiKey, openRouterModel, deepseekApiKey } = { ...req.body, ...config };

    const requestConfig = {
        aiProvider: aiProvider || config.aiProvider,
        geminiApiKey: geminiApiKey || config.geminiApiKey,
        openRouterApiKey: openRouterApiKey || config.openRouterApiKey,
        openRouterModel: openRouterModel || config.openRouterModel,
        deepseekApiKey: deepseekApiKey || config.deepseekApiKey
    };

    if (!topic) {
        return res.status(400).json({ error: 'Topic is required' });
    }

    if (!wpUrl || !wpUsername || !wpAppPassword) {
        return res.status(400).json({ error: 'WordPress credentials required' });
    }

    try {
        let url = wpUrl.trim().replace(/\/+$/, '');
        if (!/^https?:\/\//i.test(url)) url = `https://${url}`;

        const headers = getAuthHeader(wpUsername, wpAppPassword);
        const response = await axios.get(`${url}/wp-json/wp/v2/posts?per_page=30&status=publish`, { headers });

        if (requestConfig.aiProvider === 'deepseek') {
            process.env.DEEPSEEK_API_KEY = requestConfig.deepseekApiKey;
            process.env.AI_PROVIDER = 'deepseek';
        } else if (requestConfig.aiProvider === 'openrouter') {
            process.env.OPENROUTER_API_KEY = requestConfig.openRouterApiKey;
            process.env.OPENROUTER_MODEL = requestConfig.openRouterModel || 'openrouter/free';
            process.env.AI_PROVIDER = 'openrouter';
        } else if (requestConfig.aiProvider === 'gemini') {
            process.env.GEMINI_API_KEY = requestConfig.geminiApiKey;
            process.env.AI_PROVIDER = 'gemini';
        } else {
            return res.status(400).json({ error: 'No active AI Provider chosen or enabled' });
        }

        const suggestions = await aiService.suggestInternalLinks(topic, response.data, requestConfig);
        res.json({ suggestions });
    } catch (error) {
        console.error('Suggest Links Error:', error);
        res.status(500).json({ error: 'Failed to suggest internal links' });
    }
});

const multer = require('multer');
const FormData = require('form-data');

const upload = multer({ storage: multer.memoryStorage() });

// Get all categories
app.post('/api/wp/categories', async (req, res) => {
    const config = extractConfig(req.body);
    const { wpUrl, wpUsername, wpAppPassword } = { ...req.body, ...config };

    if (!wpUrl || !wpUsername || !wpAppPassword) {
        return res.status(400).json({ error: 'WordPress credentials required' });
    }

    try {
        let url = wpUrl.trim().replace(/\/+$/, '');
        if (!/^https?:\/\//i.test(url)) url = `https://${url}`;

        const headers = getAuthHeader(wpUsername, wpAppPassword);
        const response = await axios.get(`${url}/wp-json/wp/v2/categories?per_page=100`, { headers });
        res.json(response.data);
    } catch (error) {
        console.error('WP Categories Error:', error.response?.data || error.message);
        res.status(500).json({ error: 'Failed to fetch categories' });
    }
});

// Get all tags
app.post('/api/wp/tags', async (req, res) => {
    const config = extractConfig(req.body);
    const { wpUrl, wpUsername, wpAppPassword } = { ...req.body, ...config };

    if (!wpUrl || !wpUsername || !wpAppPassword) {
        return res.status(400).json({ error: 'WordPress credentials required' });
    }

    try {
        let url = wpUrl.trim().replace(/\/+$/, '');
        if (!/^https?:\/\//i.test(url)) url = `https://${url}`;

        const headers = getAuthHeader(wpUsername, wpAppPassword);
        const response = await axios.get(`${url}/wp-json/wp/v2/tags?per_page=100`, { headers });
        res.json(response.data);
    } catch (error) {
        console.error('WP Tags Error:', error.response?.data || error.message);
        res.status(500).json({ error: 'Failed to fetch tags' });
    }
});

// Create Category
app.post('/api/wp/categories/create', async (req, res) => {
    const config = extractConfig(req.body);
    const { name, wpUrl, wpUsername, wpAppPassword } = { ...req.body, ...config };

    if (!wpUrl || !wpUsername || !wpAppPassword) {
        return res.status(400).json({ error: 'WordPress credentials required' });
    }

    try {
        let url = wpUrl.trim().replace(/\/+$/, '');
        if (!/^https?:\/\//i.test(url)) url = `https://${url}`;

        const headers = getAuthHeader(wpUsername, wpAppPassword);
        const response = await axios.post(`${url}/wp-json/wp/v2/categories`, { name }, { headers });
        res.json(response.data);
    } catch (error) {
        console.error('Create Category Error:', error.response?.data || error.message);
        res.status(500).json({ error: 'Failed to create category' });
    }
});

// Create Tag
app.post('/api/wp/tags/create', async (req, res) => {
    const config = extractConfig(req.body);
    const { name, wpUrl, wpUsername, wpAppPassword } = { ...req.body, ...config };

    if (!wpUrl || !wpUsername || !wpAppPassword) {
        return res.status(400).json({ error: 'WordPress credentials required' });
    }

    try {
        let url = wpUrl.trim().replace(/\/+$/, '');
        if (!/^https?:\/\//i.test(url)) url = `https://${url}`;

        const headers = getAuthHeader(wpUsername, wpAppPassword);
        const response = await axios.post(`${url}/wp-json/wp/v2/tags`, { name }, { headers });
        res.json(response.data);
    } catch (error) {
        if (error.response?.data?.code === 'term_exists') {
            const existingId = error.response.data.data.term_id;
            return res.json({ id: existingId, name });
        }
        console.error('Create Tag Error:', error.response?.data || error.message);
        res.status(500).json({ error: 'Failed to create tag' });
    }
});

// Upload media to WordPress
app.post('/api/wp/media', upload.single('file'), async (req, res) => {
    const config = extractConfig(req.body);
    const { wpUrl, wpUsername, wpAppPassword } = { ...req.body, ...config };

    if (!req.file) {
        return res.status(400).json({ error: 'No file uploaded' });
    }

    if (!wpUrl || !wpUsername || !wpAppPassword) {
        return res.status(400).json({ error: 'WordPress credentials required' });
    }

    try {
        let url = wpUrl.trim().replace(/\/+$/, '');
        if (!/^https?:\/\//i.test(url)) url = `https://${url}`;

        const form = new FormData();
        form.append('file', req.file.buffer, {
            filename: req.file.originalname,
            contentType: req.file.mimetype,
        });

        const headers = getAuthHeader(wpUsername, wpAppPassword);
        const response = await axios.post(`${url}/wp-json/wp/v2/media`, form, {
            headers: {
                ...headers,
                ...form.getHeaders(),
            },
        });

        res.json({ success: true, mediaId: response.data.id, sourceUrl: response.data.source_url });
    } catch (error) {
        console.error('WP Media Upload Error:', error.response?.data || error.message);
        res.status(500).json({ error: 'Failed to upload media to WordPress' });
    }
});

// Publish to WordPress
app.post('/api/wp/publish', async (req, res) => {
    const config = extractConfig(req.body);
    const { title, content, status, categories, tags, excerpt, slug, featured_media, wpUrl, wpUsername, wpAppPassword } = { ...req.body, ...config };

    if (!wpUrl || !wpUsername || !wpAppPassword) {
        return res.status(400).json({ error: 'WordPress credentials required' });
    }

    try {
        let url = wpUrl.trim().replace(/\/+$/, '');
        if (!/^https?:\/\//i.test(url)) url = `https://${url}`;

        const headers = getAuthHeader(wpUsername, wpAppPassword);

        // Safely force word wrapping on the WordPress theme's CSS
        // This prevents long strings/URLs from going 'out of the margin'
        const safeWrappedContent = `
<div class="ai-generated-post" style="overflow-wrap: break-word; word-wrap: break-word; -ms-word-break: break-all; word-break: break-word;">
${content}
</div>
        `.trim();

        const postData = {
            title,
            content: safeWrappedContent,
            status: status || 'draft',
            categories,
            tags,
            excerpt,
            slug,
            featured_media
        };

        if (req.body.date) {
            postData.date = req.body.date;
            // WP accepts ISO-8601 date, let's keep status as 'future' if it's in the future and not drafted
            if (new Date(req.body.date) > new Date() && (!status || status === 'publish')) {
                postData.status = 'future';
            }
        }

        let response;
        if (req.body.id) {
            // Update existing post
            response = await axios.post(`${url}/wp-json/wp/v2/posts/${req.body.id}`, postData, { headers });
        } else {
            // Create new post
            response = await axios.post(`${url}/wp-json/wp/v2/posts`, postData, { headers });
        }

        res.json({ success: true, post: response.data });
    } catch (error) {
        console.error('Publish Error:', error.response?.data || error.message);
        res.status(500).json({ error: 'Failed to publish post' });
    }
});

// Start automated publishing cron service
startCronService(app);

// Start Google Search Console service routes
startGscService(app);

app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
