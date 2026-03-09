const axios = require('axios');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.resolve(__dirname, '../.env') });

async function checkKey() {
    const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${process.env.GEMINI_API_KEY}`;
    try {
        const response = await axios.get(url);
        console.log('Available Models:', response.data.models.map(m => m.name).join(', '));
    } catch (err) {
        console.error('Error fetching models:', err.response?.data?.error || err.message);
    }
}

checkKey();
