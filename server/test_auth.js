require('dotenv').config({ path: '../.env' });
const axios = require('axios');
async function run() {
    const url = process.env.WP_URL + '/wp-json/wp/v2/users/me';
    const pwd = process.env.WP_APP_PASSWORD.replace(/\s+/g, ''); // strip spaces
    const creds = process.env.WP_USERNAME + ':' + pwd;
    const headers = { Authorization: 'Basic ' + Buffer.from(creds).toString('base64'), 'Content-Type': 'application/json' };
    try {
        const res = await axios.get(url, { headers });
        console.log('Auth Success! User ID:', res.data.id);
    } catch (e) {
        console.error('Auth Error Status:', e.response?.status);
        if (e.response?.status === 401) {
            console.error('Auth Error Data:', JSON.stringify(e.response?.data, null, 2));
        } else {
            console.error('Auth Error Data:', e.message);
        }
    }
}
run();
