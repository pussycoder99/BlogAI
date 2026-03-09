import axios from 'axios';

const API_BASE = 'http://localhost:5001/api';

// Create an axios instance
const api = axios.create({
    baseURL: API_BASE
});

// Helper to attach user config to requests
export const withUserConfig = (userConfig) => {
    return {
        // WordPress endpoints
        getActivity: () => api.post('/wp/activity', userConfig),
        searchPosts: (q) => api.post('/wp/posts/search', { ...userConfig, q }),
        getAllPosts: () => api.post('/wp/posts/all', userConfig),
        getCategories: () => api.post('/wp/categories', userConfig),
        getTags: () => api.post('/wp/tags', userConfig),
        createCategory: (name) => api.post('/wp/categories/create', { ...userConfig, name }),
        createTag: (name) => api.post('/wp/tags/create', { ...userConfig, name }),

        // Config endpoints
        testWp: () => api.post('/config/test-wp', userConfig),
        testAi: () => api.post('/config/test-ai', userConfig),

        // AI endpoints
        suggestIdeas: (activity) => api.post('/ai/suggest-ideas', { ...userConfig, activity }),
        refineIdea: (customIdea, activity) => api.post('/ai/refine-idea', { ...userConfig, customIdea, activity }),
        generateContent: (idea, config, activityContext, links) =>
            api.post('/ai/generate-content', { ...userConfig, idea, config, activityContext, links }),
        suggestInternalLinks: (topic) => api.post('/ai/suggest-internal-links', { ...userConfig, topic }),

        // Publishing
        publish: (postData) => api.post('/wp/publish', { ...userConfig, ...postData }),

        // Media upload
        uploadMedia: (file) => {
            const formData = new FormData();
            formData.append('file', file);
            // We need to handle this differently as it needs multipart form data
            return api.post('/wp/media', formData, {
                headers: { 'Content-Type': 'multipart/form-data' },
                data: { ...userConfig } // This won't work, need separate handling
            });
        }
    };
};

export const testWpConnection = (userConfig) => api.post('/config/test-wp', userConfig);
export const testAiConnection = (userConfig) => api.post('/config/test-ai', userConfig);
export const saveConfig = () => api.post('/config/save', {});

export default api;
