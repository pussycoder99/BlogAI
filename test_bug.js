const { sanitizeForWordPress } = require('./server/htmlSanitizer');

const inputHtml = `
<h2>What is OpenClaw and Why Do You Need Hosting?</h2>
<p>OpenClaw is a free, open-
source web interface that lets you chat with AI models like ChatGPT, Claude, and others from one place. It's like having your own private ChatGPT dashboard. But to use it 24/7, you need reliable hosting.</p>
`;

console.log("Input:");
console.log(inputHtml);
console.log("\nOutput:");
console.log(sanitizeForWordPress(inputHtml));
