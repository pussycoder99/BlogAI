const { Client, Databases } = require('node-appwrite');
const client = new Client()
    .setEndpoint('https://tool1.snbdhost.com/v1')
    .setProject('69a618170019fd5f125d')
    .setKey(process.env.APPWRITE_API_KEY);
const databases = new Databases(client);

databases.listDocuments('blogai_db', 'users').then(response => {
    response.documents.forEach(doc => {
         console.log(doc.email, "automation:", doc.automationEnabled, "schedule length:", doc.automationSchedule ? doc.automationSchedule.length : 0);
    });
}).catch(console.error);
