import { createContext, useContext, useState, useEffect } from 'react';
import { account, databases, client, APPWRITE_CONFIG } from '../lib/appwrite';
import { Query } from 'appwrite';

const AuthContext = createContext();

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [userConfig, setUserConfig] = useState(null);
    const [appwriteStatus, setAppwriteStatus] = useState(null);
    const [showWelcome, setShowWelcome] = useState(false);

    // Check if user is logged in on mount
    useEffect(() => {
        checkUserStatus();
    }, []);

    // Ping Appwrite to verify connection
    const checkAppwriteConnection = async () => {
        try {
            await client.ping();
            setAppwriteStatus('connected');
            return true;
        } catch (error) {
            console.error('Appwrite connection failed:', error);
            setAppwriteStatus('disconnected');
            return false;
        }
    };

    const checkUserStatus = async () => {
        try {
            const userData = await account.get();
            setUser(userData);

            // Load user config from database
            await loadUserConfig(userData.$id);
        } catch (error) {
            console.log('No user logged in');
            setUser(null);
            setUserConfig(null);
        } finally {
            setLoading(false);
        }
    };

    const loadUserConfig = async (userId) => {
        try {
            const response = await databases.listDocuments(
                APPWRITE_CONFIG.databaseId,
                APPWRITE_CONFIG.usersCollectionId,
                [Query.equal("userId", userId)]
            );

            if (response.documents.length > 0) {
                setUserConfig(response.documents[0]);
                // Check if user has seen welcome popup
                if (!response.documents[0].hasSeenWelcome) {
                    setShowWelcome(true);
                }
            }
        } catch (error) {
            console.log('No user config found');
            setUserConfig(null);
        }
    };

    const login = async (email, password) => {
        try {
            await account.createEmailPasswordSession(email, password);
            await checkUserStatus();
            return { success: true };
        } catch (error) {
            console.error('Login failed:', error);
            return { success: false, error: error.message };
        }
    };

    const signup = async (email, password, name) => {
        try {
            await account.create('unique()', email, password, name);

            // Auto-login after signup
            await account.createEmailPasswordSession(email, password);

            // Create user config document
            await createUserConfig();

            await checkUserStatus();
            // Show welcome popup on first signup
            setShowWelcome(true);
            return { success: true };
        } catch (error) {
            console.error('Signup failed:', error);
            return { success: false, error: error.message };
        }
    };

    const createUserConfig = async () => {
        try {
            const userData = await account.get();

            await databases.createDocument(
                APPWRITE_CONFIG.databaseId,
                APPWRITE_CONFIG.usersCollectionId,
                'unique()',
                {
                    userId: userData.$id,
                    email: userData.email,
                    name: userData.name || '',
                    wpUrl: '',
                    wpUsername: '',
                    wpAppPassword: '',
                    geminiApiKey: '',
                    openRouterApiKey: '',
                    openRouterModel: 'openrouter/free',
                    deepseekApiKey: '',
                    aiProvider: 'openrouter',
                    hasSeenWelcome: false,
                    automationEnabled: false,
                    outboundLinks: '',
                    automationSchedule: '[]',
                    gscTokens: null,
                    gscProperty: null
                }
            );
        } catch (error) {
            console.error('Failed to create user config:', error);
        }
    };

    const updateUserConfig = async (configData) => {
        try {
            const userData = await account.get();

            // Check if config exists
            const existing = await databases.listDocuments(
                APPWRITE_CONFIG.databaseId,
                APPWRITE_CONFIG.usersCollectionId,
                [Query.equal("userId", userData.$id)]
            );

            if (existing.documents.length > 0) {
                // Update existing config
                await databases.updateDocument(
                    APPWRITE_CONFIG.databaseId,
                    APPWRITE_CONFIG.usersCollectionId,
                    existing.documents[0].$id,
                    configData
                );
            } else {
                // Create new config
                await databases.createDocument(
                    APPWRITE_CONFIG.databaseId,
                    APPWRITE_CONFIG.usersCollectionId,
                    'unique()',
                    {
                        userId: userData.$id,
                        ...configData
                    }
                );
            }

            // Reload user config
            await loadUserConfig(userData.$id);
            return { success: true };
        } catch (error) {
            console.error('Failed to update user config:', error);
            return { success: false, error: error.message };
        }
    };

    const dismissWelcome = async () => {
        setShowWelcome(false);
        // Mark as seen in Appwrite
        if (userConfig) {
            await updateUserConfig({ hasSeenWelcome: true });
        }
    };

    const logout = async () => {
        try {
            await account.deleteSession('current');
            setUser(null);
            setUserConfig(null);
            setShowWelcome(false);
            return { success: true };
        } catch (error) {
            console.error('Logout failed:', error);
            return { success: false, error: error.message };
        }
    };

    const value = {
        user,
        loading,
        userConfig,
        appwriteStatus,
        showWelcome,
        login,
        signup,
        logout,
        updateUserConfig,
        dismissWelcome,
        checkAppwriteConnection,
        checkUserStatus
    };

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
};
