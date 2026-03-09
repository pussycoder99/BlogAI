const axios = require('axios');

const DEEPSEEK_API_URL = 'https://api.deepseek.com';

function extractJson(text) {
    if (!text) return null;

    // DEBUG: Write exactly what the model returned to a file
    require('fs').appendFileSync('/tmp/extract_json_debug_deepseek.txt', "\n\n=== NEW EXTRACTION ===\n" + text + "\n====================\n");

    let cleanText = text.replace(/<think>[\s\S]*?<\/think>/g, '').trim();

    const codeBlockMatch = cleanText.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
    if (codeBlockMatch && codeBlockMatch[1]) {
        cleanText = codeBlockMatch[1].trim();
    }

    try {
        return JSON.parse(cleanText);
    } catch (e) {
        const startObj = cleanText.indexOf('{');
        const startArr = cleanText.indexOf('[');

        let startIndex = startObj;
        let isArray = false;

        if (startObj !== -1 && startArr !== -1) {
            if (startArr < startObj) {
                startIndex = startArr;
                isArray = true;
            }
        } else if (startArr !== -1) {
            startIndex = startArr;
            isArray = true;
        }

        if (startIndex === -1) return null;

        let closingChar = isArray ? ']' : '}';
        let currentStr = cleanText.substring(startIndex);

        let lastClose = currentStr.lastIndexOf(closingChar);
        while (lastClose !== -1) {
            let candidate = currentStr.substring(0, lastClose + 1);
            try {
                return JSON.parse(candidate);
            } catch (err) {
                lastClose = currentStr.lastIndexOf(closingChar, lastClose - 1);
            }
        }
    }

    return null;
}

function getDeepSeekConfig(config = {}) {
    const passedKey = config?.deepseekApiKey || config?.config?.deepseekApiKey || config?.apiKey;

    return {
        apiKey: passedKey || process.env.DEEPSEEK_API_KEY || '',
        model: 'deepseek-chat'
    };
}

function getClient(apiKey = null) {
    const key = apiKey;
    if (!key) {
        throw new Error('No DeepSeek API key configured.');
    }
    return axios.create({
        baseURL: DEEPSEEK_API_URL,
        headers: {
            'Authorization': `Bearer ${key}`,
            'Content-Type': 'application/json'
        }
    });
}

async function generateContent(prompt, config = {}) {
    const requestConfig = getDeepSeekConfig(config);

    if (!requestConfig.apiKey) {
        throw new Error('No DeepSeek API key configured.');
    }

    try {
        const client = getClient(requestConfig.apiKey);
        const requestBody = {
            model: requestConfig.model,
            messages: [
                {
                    role: 'user',
                    content: prompt
                }
            ],
            stream: false
        };

        const response = await client.post('/chat/completions', requestBody);

        return response.data.choices[0].message.content;
    } catch (error) {
        console.error('DeepSeek API Error:', error.response?.data || error.message);
        throw new Error(error.response?.data?.error?.message || error.message);
    }
}

async function testConnection(apiKey) {
    try {
        const client = getClient(apiKey);
        const requestBody = {
            model: 'deepseek-chat',
            messages: [
                {
                    role: 'system',
                    content: 'You are a helpful assistant.'
                },
                {
                    role: 'user',
                    content: 'Hello!'
                }
            ],
            max_tokens: 10,
            stream: false
        };

        const response = await client.post('/chat/completions', requestBody);

        return {
            success: true,
            model: response.data.model,
            message: 'Connection successful!'
        };
    } catch (error) {
        console.error('DeepSeek Test Error:', error.response?.data || error.message);
        throw new Error(error.response?.data?.error?.message || error.message);
    }
}

async function analyzeActivity(activity, config = {}) {
    const postTitles = activity.posts.map(p => p.title.rendered || p.title).join(', ');
    const pageTitles = activity.pages.map(p => p.title.rendered || p.title).join(', ');
    const categories = activity.categories.join(', ');

    const prompt = `
        You are an expert Content Strategist and SEO Specialist. Analyze the following WordPress website content and perform a "Gap Analysis". 
        
        Recent Posts: ${postTitles}
        Recent Pages: ${pageTitles}
        Categories: ${categories}

        Goal: Suggest 5 new blog post ideas that:
        1. Fill content gaps (topics not covered yet but relevant).
        2. Are highly relevant to the existing categories and audience.
        3. Do NOT duplicate existing post titles.
        4. Focus on high-value, trending topics in the same niche.

        For each idea, identify a core "Focus Keyword".

        Return a JSON array of objects with the following keys:
        - title: String (compelling, SEO-friendly title)
        - focusKeyword: String (The main keyword to target)
        - reason: String (detailed explanation of the gap this fills)
        - score: Number (1-100 relevance score)
        - suggestedTags: Array of Strings
    `;

    try {
        const text = await generateContent(prompt, config);
        require('fs').appendFileSync('/tmp/ai_log.txt', "\n--- DEEPSEEK ANALYZE ACTIVITY OUTPUT ---\n" + text + "\n");

        const parsed = extractJson(text);
        if (Array.isArray(parsed)) {
            return parsed;
        } else if (parsed && typeof parsed === 'object') {
            const possibleArray = Object.values(parsed).find(val => Array.isArray(val));
            if (possibleArray) return possibleArray;
        }
        return Array.isArray(parsed) ? parsed : [];
    } catch (error) {
        console.error('DeepSeek Analysis Error:', error);
        return [];
    }
}

async function refineCustomIdea(customIdea, activity, config = {}) {
    const postTitles = activity.posts.map(p => p.title.rendered || p.title).join(', ');

    const prompt = `
        A user has a raw blog post idea: "${customIdea}"
        
        Based on the existing website content (Recent Posts: ${postTitles}), refine this idea into a professional, SEO-optimized blog post suggestion.
        
        SEO Requirements for refinement:
        1. Identification of a clear "Focus Keyword".
        2. Creation of a catchy title that ideally starts with the keyword, uses a "Power Word" (e.g. Best, Ultimate, Secret, Proven), and includes a number if appropriate.
        3. Ensuring the topic is unique compared to previous posts.
        4. CRITICAL: The generated title MUST NOT exceed 60 characters (INCLUDING SPACES. Every space counts as 1 character). This is an absolute limit. If your title is >60 characters, you must shorten it.
        
        Return a JSON object with:
        - title: String (The refined, catchy title)
        - focusKeyword: String (The identified target keyword)
        - reason: String (Why this is a good addition to the site right now)
        - score: Number (1-100 relevance score based on site context)
        - suggestedTags: Array of Strings
    `;

    try {
        const text = await generateContent(prompt, config);
        return extractJson(text);
    } catch (error) {
        console.error('DeepSeek Refine Error:', error);
        return null;
    }
}

async function generateBlogPost(idea, config, activityContext = [], links = {}) {
    const previousTitles = activityContext.map(p => p.title.rendered || p.title).join(', ');
    const focusKeyword = config.keyword || idea.focusKeyword || idea.title.split(' ')[0];

    const outboundLinksText = links.outbound && links.outbound.length > 0
        ? links.outbound.map(l => `- ${l.url} (anchor text: "${l.anchorText || 'relevant keyword'}")`).join('\n')
        : 'None provided';

    const internalLinksText = links.internal && links.internal.length > 0
        ? links.internal.map(l => `- ${l.url} (title: "${l.title}")`).join('\n')
        : 'None provided';

    const prompt = `
        You are a Premium SEO Content Writer. Create a high-quality, comprehensive blog post that will rank #1 on Google and pass all Rank Math SEO checks.
        
        Topic/Idea: ${idea.title}
        Focus Keyword: ${focusKeyword}
        
        Configuration:
        - Language: ${config.language || 'English'}
        - Tone: ${config.tone || 'Professional'}
        - Target Audience: ${config.audience || 'General'}
        - Length: ${config.length || 'Medium'} (Aim for 800-1200 words if Medium, 1500+ if Long)

        Site Context (Previous Posts): ${previousTitles}
        
        // NEW: LINK INSERTION REQUIREMENTS
        OUTBOUND LINKS (External websites to link to):
        ${outboundLinksText}
        
        INBOUND LINKS (Internal pages/posts to link to):
        ${internalLinksText}
        
        STRICT SEO & WRITING REQUIREMENTS:
        1. WRITING STYLE: The content MUST be written in clean, easy-to-read, ESL-level English. Engaging content and high readability are your primary focus. Avoid overly complex vocabulary. Write as if you are explaining to a high schooler.
        2. TITLE (CRITICAL): Must include the Focus Keyword (preferably at the start), a Power Word, and a Number. The title MUST be strictly less than or equal to 60 characters long (INCLUDING SPACES. Every space counts as 1 character). Count the characters. If it is over 60 characters, you MUST rewrite it to be shorter.
        3. KEYWORD PLACEMENT:
           - In the first 10% of the content.
           - In at least one H2 and one H3 subheading.
           - Naturally throughout the content (aim for 1-1.5% density).
        4. LINK INSERTION (CRITICAL):
           - Insert the OUTBOUND links naturally on relevant keywords throughout the content
           - Insert the INBOUND links to internal pages where contextually appropriate
           - Each link should be wrapped in standard anchor tags: <a href="URL">anchor text</a>
           - CRITICAL RULE: DO NOT put an anchor tag inside an href attribute. NEVER output "<a href='<a href...'>"
           - Use descriptive anchor text that includes the focus keyword when possible
           - Aim for 2-4 outbound links and 2-4 internal links spread throughout
        5. LENGTH: Provide meaty, detailed content. Short is NOT an option. Minimum 700 words.
        6. HTML STRUCTURE (CRITICAL): 
           - The "content" field MUST BE 100% VALID, CLEAN HTML.
           - DO NOT USE MARKDOWN (No **, no ##, no [], no () for links).
           - ONLY use these specific HTML tags: <h2>, <h3>, <p>, <ul>, <li>, <strong>, <em>, <a>, blockquote.
           - DO NOT use <html>, <body>, <div>, <article>, <header>, or any other semantic wrappers. Just the raw post content.
           - Separate ALL block-level elements (like </p> and <h2>) with a newline character (\\n) so the layout is readable.
           - Ensure every single tag is perfectly opened and closed.
        7. META (CRITICAL): Include a meta description that MUST contain the Focus Keyword and strictly limit it to exactly 150-160 characters (INCLUDING SPACES). Count the characters.
        8. SLUG (CRITICAL): Create a URL-friendly permalink slug containing the Focus Keyword. The slug MUST NOT exceed 75 characters (INCLUDING HYPHENS). Count the characters.
        9. JSON FORMATTING (CRITICAL):
           - You MUST return ONLY valid JSON.
           - You MUST escape ALL double quotes inside the "content" HTML string using a backslash (\\").
           - Example: "content": "<h2>Main Title</h2>\\n<p>This is a paragraph with a <a href=\\"https://example.com\\">working link</a>.</p>"
        
        Return ONLY a raw JSON object with:
        - title: String
        - content: String (HTML format with embedded links)
        - metaDescription: String
        - slug: String
        - excerpt: String
        - focusKeyword: String
        - suggestedCategories: Array of Strings
        - suggestedTags: Array of Strings
        - linksUsed: Object containing { outbound: Array, internal: Array } - list each link that was actually used in the content
    `;

    try {
        const text = await generateContent(prompt, config);
        require('fs').appendFileSync('/tmp/ai_log.txt', "\n--- DEEPSEEK GENERATE CONTENT OUTPUT ---\n" + text + "\n");

        return extractJson(text);
    } catch (error) {
        console.error('DeepSeek Generation Error:', error);
        throw error;
    }
}

async function suggestInternalLinks(topic, existingPosts, config = {}) {
    const postTitles = existingPosts.map(p => ({ id: p.id, title: p.title?.rendered || p.title, url: p.link })).slice(0, 20);

    if (postTitles.length === 0) {
        return [];
    }

    const prompt = `
        You are an SEO Expert specializing in internal linking strategy.
        
        Current blog post topic: "${topic}"
        
        Available internal pages/posts from the website:
        ${postTitles.map(p => `- ID: ${p.id}, Title: "${p.title}", URL: ${p.url}}`).join('\n')}
        
        Task: Analyze the topic above and recommend which internal pages would be most valuable to link to from this new content.
        
        Consider:
        1. Relevance - Do the existing posts cover related/substantive topics?
        2. SEO Value - Would linking to these help establish topic clusters?
        3. User Value - Would readers find these links useful?
        
        Return a JSON array of objects with the following structure (max 5 suggestions):
        [
            {
                "id": number (the post ID),
                "title": string (the post title),
                "url": string (the post URL),
                "reason": string (why this link is relevant and valuable)
            }
        ]
        
        Only include posts that are truly relevant. If none are relevant, return an empty array.
    `;

    try {
        const text = await generateContent(prompt, config);
        return extractJson(text);
    } catch (error) {
        console.error('DeepSeek Suggest Links Error:', error);
        return [];
    }
}

module.exports = {
    testConnection,
    analyzeActivity,
    refineCustomIdea,
    generateBlogPost,
    suggestInternalLinks,
    getDeepSeekConfig
};
