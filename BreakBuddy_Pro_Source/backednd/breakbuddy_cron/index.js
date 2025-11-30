'use strict';

const express = require('express');
const catalyst = require('zcatalyst-sdk-node');
const https = require('https');

const app = express();
app.use(express.json());

// 1. PASTE YOUR WEBHOOK URL HERE
const CLIQ_WEBHOOK_URL = "https://cliq.zoho.in/api/v2/bots/breakbuddy/incoming?zapikey=1001.34c22117711d97b401d80f70ab5eda2e.5423173e0aec602e1ed6d8f4c014774b"; 

// Helper to send data safely
function sendToCliq(data) {
    return new Promise((resolve, reject) => {
        const urlObj = new URL(CLIQ_WEBHOOK_URL);
        const options = {
            hostname: urlObj.hostname,
            path: urlObj.pathname + urlObj.search,
            method: 'POST',
            headers: { 'Content-Type': 'application/json' }
        };

        const req = https.request(options, (res) => {
            resolve(res.statusCode);
        });

        req.on('error', (e) => reject(e));
        req.write(data);
        req.end();
    });
}

app.all('/*', async (req, res) => {
    const appCatalyst = catalyst.initialize(req);
    const zcql = appCatalyst.zcql();

    try {
        // 2. Get Users (Active & DND False)
        const query = "SELECT cliq_user_id, full_name FROM BB_Users WHERE is_active = true AND dnd_enabled = false";
        const userList = await zcql.executeZCQLQuery(query);

        if (userList.length === 0) {
            return res.status(200).json({ message: "No users to remind." });
        }

        // 3. Loop and Send
        let count = 0;
        for (const row of userList) {
            const user = row.BB_Users;
            
            // Payload
            const payload = JSON.stringify({
                "text": `🔔 **Hey ${user.full_name}!** Time to stretch! 🧘`,
                "user_id": user.cliq_user_id,
                "user_name": user.full_name
            });

            await sendToCliq(payload);
            count++;
        }

        res.status(200).json({ status: "success", message: `Reminded ${count} users.` });

    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = app;