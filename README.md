# WP BlogAI - Advanced WordPress Content Management

WP BlogAI is a modern, AI-powered SaaS dashboard designed to revolutionize WordPress content creation, ideation, and management. Built with a robust React (Vite) frontend and an Express backend, it integrates seamlessly with your WordPress site using the REST API to provide a comprehensive suite of tools for bloggers and content marketers.

## 🌟 Key Features

- **AI-Powered Content Generation**: Leverage the power of Google Gemini AI to generate high-quality, SEO-optimized blog posts with multi-language support.
- **Smart Idea Lab**: Automatically analyze your recent posts and generate fresh, relevant topic suggestions tailored to your niche.
- **Advanced SEO & Internal Linking**: AI-driven SEO metadata generation and contextual internal link suggestions to boost your search rankings.
- **Google Search Console Integration**: Connect your Google account to track key performance metrics (clicks, impressions, CTR, position, top queries) directly within the dashboard.
- **Automated Publishing & Calendar View**: Schedule posts with automated scheduling algorithms and visualize your content calendar intuitively.
- **Direct WordPress Integration**: Save as draft or publish directly to your connected WordPress site with one click.
- **Premium UI/UX**: A sleek, modern interface built with Tailwind CSS v4 and Framer Motion for a fluid, responsive user experience.
- **Secure Authentication**: Built-in user authentication and configuration management powered by Appwrite.

## 🛠️ Tech Stack

**Frontend:**
- React 19 (Vite)
- Tailwind CSS v4
- Framer Motion (Animations)
- React Quill New (Rich Text Editor)
- Appwrite Web SDK

**Backend:**
- Node.js & Express v5
- Google Generative AI SDK (Gemini)
- Google APIs (Search Console Integration)
- Node Appwrite SDK
- Node Cron (Automated Task Scheduling)

## 🚀 Getting Started

### Prerequisites

1.  **WordPress Site**: A WordPress installation with the REST API enabled (default since WP 4.7).
2.  **Application Password**: 
    - Go to your WP Admin Dashboard -> **Users** -> **Profile**.
    - Scroll down to **Application Passwords**.
    - Add a new application password named "WP BlogAI" and securely copy the generated key.
3.  **Google Gemini API Key**: Obtain an API key from [Google AI Studio](https://aistudio.google.com/).
4.  **Appwrite Project**: Set up an Appwrite project for authentication.

### Installation

1. Clone the repository:
   ```bash
   git clone <your-repo-url>
   cd blogwriter
   ```

2. Install root dependencies:
   ```bash
   npm install
   ```

3. Install frontend and backend dependencies:
   ```bash
   cd server && npm install
   cd ../client && npm install
   ```

### Configuration

Create a `.env` file in the `server` directory and populate it with your credentials:

```env
# Server Configuration
PORT=5001

# WordPress Integration
WP_URL=https://your-wordpress-site.com
WP_USERNAME=your_wp_username
WP_APP_PASSWORD=your_application_password

# AI API Keys
GEMINI_API_KEY=your_gemini_api_key
```

*Note: Ensure you configure your client-side environment variables for Appwrite or other services in the `client` directory as well.*

### Running the Application

From the root directory, start both the frontend and backend concurrently:

```bash
npm run dev
```

- The backend API server will run on `http://localhost:5001`.
- The Vite frontend will be accessible at `http://localhost:5173`.

## 📁 Project Structure

```
blogwriter/
├── client/                 # React frontend (Vite, Tailwind v4)
│   ├── src/
│   │   ├── components/     # Reusable UI components
│   │   ├── views/          # Main dashboard views (Dashboard, Calendar, SEOAnalytics)
│   │   ├── context/        # React Context providers
│   │   └── ...
├── server/                 # Express backend API
│   ├── index.js            # Main server entrypoint
│   ├── htmlSanitizer.js    # Content formatting utilities
│   ├── checkKey.js         # API Key validation utilities
│   └── ...
├── package.json            # Root workspace configuration
└── README.md
```

## 🤝 Contributing

Contributions, issues, and feature requests are welcome!

## 📝 License

This project is licensed under the ISC License.