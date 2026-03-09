import { Client, Account, Databases } from 'appwrite';

const client = new Client()
    .setEndpoint('https://tool1.snbdhost.com/v1')
    .setProject('69a618170019fd5f125d');

const account = new Account(client);
const databases = new Databases(client);

// Appwrite configuration constants
export const APPWRITE_CONFIG = {
    endpoint: 'https://tool1.snbdhost.com/v1',
    projectId: '69a618170019fd5f125d',
    databaseId: 'blogai_db',
    usersCollectionId: 'users'
};

// Function to ping Appwrite and verify connection
export const pingAppwrite = async () => {
    try {
        await client.ping();
        console.log('✅ Appwrite connection successful!');
        return true;
    } catch (error) {
        console.error('❌ Appwrite connection failed:', error);
        return false;
    }
};

export { client, account, databases };
