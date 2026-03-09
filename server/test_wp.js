require('dotenv').config({ path: '../.env' });
const axios = require('axios');
async function run() {
    const url = process.env.WP_URL + '/wp-json/wp/v2/categories';
    const creds = process.env.WP_USERNAME + ':' + process.env.WP_APP_PASSWORD;
    const headers = { Authorization: 'Basic ' + Buffer.from(creds).toString('base64'), 'Content-Type': 'application/json' };
    try {
        const res = await axios.post(url, { name: "test-cat-12345" }, { headers });
        console.log('Success:', res.data);
    } catch (e) {
        console.error('WP Error Status:', e.response?.status);
        console.error('WP Error Data:', JSON.stringify(e.response?.data, null, 2));
        console.error('WP Error Message:', e.message);
    }
}
run();
