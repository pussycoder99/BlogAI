import { createContext, useContext, useState, useEffect } from 'react';
import { useAuth } from './AuthContext';
import api, { testWpConnection, testAiConnection } from '../lib/api';

const UserConfigContext = createContext();

export const useUserConfig = () => useContext(UserConfigContext);

export const UserConfigProvider = ({ children }) => {
    const { userConfig } = useAuth();
    const [config, setConfig] = useState(null);
    const [isConfigured, setIsConfigured] = useState(false);

    useEffect(() => {
        if (userConfig && userConfig.wpUrl) {
            setConfig(userConfig);
            setIsConfigured(true);
        } else {
            setConfig(null);
            setIsConfigured(false);
        }
    }, [userConfig]);

    // Test WordPress connection
    const testWp = async () => {
        if (!config) return { success: false, error: 'No configuration' };
        return await testWpConnection(config);
    };

    // Test AI connection
    const testAi = async () => {
        if (!config) return { success: false, error: 'No configuration' };
        return await testAiConnection(config);
    };

    // Get activity from WordPress
    const getActivity = async () => {
        if (!config) throw new Error('No configuration');
        const response = await api.post('/wp/activity', config);
        return response.data;
    };

    // Search posts
    const searchPosts = async (query) => {
        if (!config) throw new Error('No configuration');
        const response = await api.post('/wp/posts/search', { ...config, q: query });
        return response.data;
    };

    // Get all posts
    const getAllPosts = async () => {
        if (!config) throw new Error('No configuration');
        const response = await api.post('/wp/posts/all', config);
        return response.data;
    };

    // Get categories
    const getCategories = async () => {
        if (!config) throw new Error('No configuration');
        const response = await api.post('/wp/categories', config);
        return response.data;
    };

    // Get tags
    const getTags = async () => {
        if (!config) throw new Error('No configuration');
        const response = await api.post('/wp/tags', config);
        return response.data;
    };

    // Suggest ideas
    const suggestIdeas = async (activity) => {
        if (!config) throw new Error('No configuration');
        const response = await api.post('/ai/suggest-ideas', { ...config, activity });
        return response.data.suggestions;
    };

    // Refine idea
    const refineIdea = async (customIdea, activity) => {
        if (!config) throw new Error('No configuration');
        const response = await api.post('/ai/refine-idea', { ...config, customIdea, activity });
        return response.data.suggestion;
    };

    // Generate content
    const generateContent = async (idea, ideaConfig, activityContext, links) => {
        if (!config) throw new Error('No configuration');
        const response = await api.post('/ai/generate-content', {
            ...config,
            idea,
            config: ideaConfig,
            activityContext,
            links
        });
        return response.data;
    };

    // Suggest internal links
    const suggestInternalLinks = async (topic) => {
        if (!config) throw new Error('No configuration');
        const response = await api.post('/ai/suggest-internal-links', { ...config, topic });
        return response.data.suggestions;
    };

    // Publish post
    const publishPost = async (postData) => {
        if (!config) throw new Error('No configuration');
        const response = await api.post('/wp/publish', { ...config, ...postData });
        return response.data;
    };

    // Create category
    const createCategory = async (name) => {
        if (!config) throw new Error('No configuration');
        const response = await api.post('/wp/categories/create', { ...config, name });
        return response.data;
    };

    // Create tag
    const createTag = async (name) => {
        if (!config) throw new Error('No configuration');
        const response = await api.post('/wp/tags/create', { ...config, name });
        return response.data;
    };

    // Get automation schedule
    const getAutomationSchedule = async (userId) => {
        if (!config || !userId) throw new Error('No configuration or user ID');
        const response = await api.post('/automation/schedule', { userId });
        return response.data.schedule;
    };

    const value = {
        config,
        isConfigured,
        testWp,
        testAi,
        getActivity,
        searchPosts,
        getAllPosts,
        getCategories,
        getTags,
        suggestIdeas,
        refineIdea,
        generateContent,
        suggestInternalLinks,
        publishPost,
        createCategory,
        createTag,
        getAutomationSchedule
    };

    return (
        <UserConfigContext.Provider value={value}>
            {children}
        </UserConfigContext.Provider>
    );
};
