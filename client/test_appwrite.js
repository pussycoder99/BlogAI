import { Client, Databases } from 'appwrite';

const client = new Client()
    .setEndpoint('https://tool1.snbdhost.com/v1')
    .setProject('69a618170019fd5f125d');

const databases = new Databases(client);

async function test() {
    try {
        console.log("Listing databases...");
        const response = await databases.list();
        console.log("Databases:", JSON.stringify(response.databases, null, 2));
    } catch (err) {
        console.error("Error listing databases:", err.message);
    }
}

test();
