require('dotenv').config({ path: '../.env' });
const { generateContent } = require('./openRouterService');
async function run() {
    const prompt = `
        You are a Premium SEO Content Writer. Create a high-quality, comprehensive blog post.
        Topic: Test Topic
        Return ONLY a raw JSON object with:
        - title: String
        - content: String (HTML format)
    `;
    const text = await generateContent(prompt);

    // Attempt extract logic
    let cleanText = text.replace(/<think>[\s\S]*?<\/think>/g, '').trim();
    const codeBlockMatch = cleanText.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
    if (codeBlockMatch && codeBlockMatch[1]) {
        cleanText = codeBlockMatch[1].trim();
    }
    const startObj = cleanText.indexOf('{');
    const endObj = cleanText.lastIndexOf('}');
    if (startObj !== -1 && endObj !== -1) {
        cleanText = cleanText.substring(startObj, endObj + 1);
    }

    console.log('--- RAW TEXT ---');
    console.log(text.substring(0, 1000) + '... TRUNCATED ...' + text.substring(text.length - 1000));
    console.log('--- CLEAN TEXT START ---');
    console.log(cleanText);
    console.log('--- CLEAN TEXT END ---');

    try {
        JSON.parse(cleanText);
        console.log("PARSE SUCCESS!");
    } catch (e) {
        console.error("PARSE FAILED:", e.message);
    }
}
run();
