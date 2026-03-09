require('dotenv').config({ path: '../.env' });
const axios = require('axios');
async function run() {
    const key = process.env.OPENROUTER_API_KEY;
    const client = axios.create({
        baseURL: 'https://openrouter.ai/api/v1',
        headers: {
            'Authorization': `Bearer ${key}`,
            'Content-Type': 'application/json'
        }
    });

    const requestBody = {
        model: 'openrouter/free',
        messages: [
            { role: 'user', content: 'You are a Premium SEO Content Writer. Return ONLY a raw JSON object with {title, content}. Topic: Test Topic' }
        ],
        response_format: { type: "json_object" }
    };

    try {
        const res = await client.post('/chat/completions', requestBody);
        const text = res.data.choices[0].message.content;
        console.log("Raw Response:\n", text);
        console.log("Parse Attempt:");
        console.log(JSON.parse(text));
    } catch (e) {
        console.error("Error:", e.response?.data || e.message);
    }
}
run();
