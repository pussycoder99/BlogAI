const { generateBlogPost } = require('./server/openRouterService');

async function run() {
    try {
        const idea = { title: "Test Title", focusKeyword: "test validation" };
        const config = { language: "English", tone: "Professional", audience: "General", length: "Medium" };
        const res = await generateBlogPost(idea, config, [], {});
        console.log("Success:", res);
    } catch (e) {
        console.error("Failed:", e.message);
    }
}
run();
