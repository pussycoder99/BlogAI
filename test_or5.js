require('dotenv').config();
const { generateBlogPost } = require('./server/openRouterService');

async function run() {
    try {
        const idea = { title: "Ultimate Test Topic", focusKeyword: "testing integration" };
        const config = { language: "English", tone: "Professional", audience: "General", length: "Medium" };
        const res = await generateBlogPost(idea, config, [], {});
        console.log("Success! Generated post title:", res.title);
        console.log("Content generated successfully. Length:", res.content ? res.content.length : 0);
    } catch (e) {
        console.error("Failed:", e.message || e);
    }
}
run();
