const { GoogleGenerativeAI } = require('@google/generative-ai');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.resolve(__dirname, '../.env') });

async function listModels() {
    try {
        const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
        // There is no direct listModels in the JS SDK usually but we can try to find it or just try a few common names.
        // Actually, let's just try 'gemini-1.5-flash' again but maybe with a different SDK version or check the error.
        console.log('Testing with GEMINI_API_KEY:', process.env.GEMINI_API_KEY.substring(0, 10) + '...');

        const modelNames = ['gemini-1.5-flash', 'gemini-pro', 'gemini-1.5-pro'];
        for (const name of modelNames) {
            try {
                const model = genAI.getGenerativeModel({ model: name });
                const result = await model.generateContent("Hello");
                console.log(`Successfully used model: ${name}`);
                process.exit(0);
            } catch (e) {
                console.log(`Failed for model: ${name} - ${e.message}`);
            }
        }
    } catch (err) {
        console.error('Error:', err);
    }
}

listModels();
