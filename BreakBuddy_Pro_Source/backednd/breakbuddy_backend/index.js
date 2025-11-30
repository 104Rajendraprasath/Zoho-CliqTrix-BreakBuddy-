'use strict';
const express = require('express');
const catalyst = require('zcatalyst-sdk-node');
const gameLogic = require('./gamification');
const app = express();
app.use(express.json());

// 1. REGISTER
app.post('/register', async (req, res) => {
    const appCatalyst = catalyst.initialize(req);
    const zcql = appCatalyst.zcql();
    try {
        let bodyData = req.body;
        if (typeof bodyData === 'string') { try { bodyData = JSON.parse(bodyData); } catch (e) {} }
        const { user_id, user_name } = bodyData;
        const query = `SELECT ROWID FROM BB_Users WHERE cliq_user_id = '${user_id}'`;
        const search = await zcql.executeZCQLQuery(query);
        if (search.length > 0) {
            res.status(200).json({ status: 'success', message: `Welcome back!` });
        } else {
            const insert = `INSERT INTO BB_Users (cliq_user_id, full_name, total_points, is_active, frequency_mins, streak_count, last_active_date, dnd_enabled, department) VALUES ('${user_id}', '${user_name}', 0, true, 45, 0, '', false, '')`;
            await zcql.executeZCQLQuery(insert);
            res.status(200).json({ status: 'success', message: `Profile Created!` });
        }
    } catch (err) { res.status(500).json({ status: 'failure', message: err.message }); }
});

// 2. LOG ACTIVITY (With Anti-Spam & Teams)
app.post('/log_activity', async (req, res) => {
    const appCatalyst = catalyst.initialize(req);
    const zcql = appCatalyst.zcql();
    try {
        let bodyData = req.body;
        if (typeof bodyData === 'string') { try { bodyData = JSON.parse(bodyData); } catch (e) {} }
        const { user_id, activity_type } = bodyData;

        const userQuery = `SELECT ROWID, total_points, streak_count, last_active_date, dnd_enabled, department FROM BB_Users WHERE cliq_user_id = '${user_id}'`;
        const userResult = await zcql.executeZCQLQuery(userQuery);
        if (userResult.length === 0) return res.status(404).json({ status: 'error', message: 'User not found.' });

        const userRow = userResult[0].BB_Users;
        const rowId = userRow.ROWID;
        
        // Handle DND Toggle
        if (activity_type === "ToggleDND") {
            const newDND = !userRow.dnd_enabled;
            await zcql.executeZCQLQuery(`UPDATE BB_Users SET dnd_enabled = ${newDND} WHERE ROWID = '${rowId}'`);
            return res.status(200).json({ status: 'success', message: "DND Updated", dnd: newDND });
        }

        // Anti-Spam (5 Mins)
        const lastLogQuery = `SELECT logged_at FROM BB_Activity_Logs WHERE cliq_user_id = '${rowId}' ORDER BY logged_at DESC LIMIT 1`;
        const lastLogResult = await zcql.executeZCQLQuery(lastLogQuery);
        if (lastLogResult.length > 0) {
            const lastTimeStr = lastLogResult[0].BB_Activity_Logs.logged_at;
            const diffMins = (Date.now() - new Date(lastTimeStr).getTime()) / (1000 * 60);
            if (diffMins < 5) {
                return res.json({ status: 'failure', message: `⏳ Too fast! Wait ${Math.ceil(5 - diffMins)} min(s).` });
            }
        }

        // Calculate Points & Streak
        const pointsEarned = gameLogic.getPoints(activity_type);
        const newTotal = (parseInt(userRow.total_points) || 0) + pointsEarned;
        let streak = parseInt(userRow.streak_count) || 0;
        const today = new Date().toISOString().split('T')[0];
        
        let yesterdayDate = new Date(); yesterdayDate.setDate(yesterdayDate.getDate() - 1);
        const yesterday = yesterdayDate.toISOString().split('T')[0];

        if (userRow.last_active_date !== today) {
            streak = (userRow.last_active_date === yesterday) ? streak + 1 : 1;
        }

        // Update DB
        await zcql.executeZCQLQuery(`UPDATE BB_Users SET total_points = ${newTotal}, streak_count = ${streak}, last_active_date = '${today}' WHERE ROWID = '${rowId}'`);
        
        // Update Team Score
        const department = userRow.department;
        if (department && department !== '') {
            const teamQ = `SELECT ROWID, team_score FROM BB_Teams WHERE team_name = '${department}'`;
            const teamRes = await zcql.executeZCQLQuery(teamQ);
            if (teamRes.length > 0) {
                const newTeamScore = (parseInt(teamRes[0].BB_Teams.team_score) || 0) + pointsEarned;
                await zcql.executeZCQLQuery(`UPDATE BB_Teams SET team_score = ${newTeamScore} WHERE ROWID = '${teamRes[0].BB_Teams.ROWID}'`);
            }
        }

        // Log & Badge
        const uniqueLogId = Date.now(); 
        const currentTime = new Date().toISOString().slice(0, 19).replace('T', ' ');
        await zcql.executeZCQLQuery(`INSERT INTO BB_Activity_Logs (log_id, activity_type, points_earned, cliq_user_id, status, logged_at) VALUES (${uniqueLogId}, '${activity_type}', ${pointsEarned}, '${rowId}', 'Completed', '${currentTime}')`);

        const newBadge = gameLogic.checkNewBadge(userRow.total_points, pointsEarned);
        if (newBadge) {
            try { await zcql.executeZCQLQuery(`INSERT INTO BB_Badges (badge_id, badge_name, badge_code, earned_date, cliq_user_id) VALUES (${Date.now()}, '${newBadge.name}', '${newBadge.id}', '${currentTime}', '${rowId}')`); } catch(e){}
        }

        res.status(200).json({ status: 'success', streak: streak });
    } catch (err) { res.status(500).json({ status: 'failure' }); }
});

// 3. GET STATS
app.post('/get_stats', async (req, res) => {
    const appCatalyst = catalyst.initialize(req);
    const zcql = appCatalyst.zcql();
    try {
        let bodyData = req.body;
        if (typeof bodyData === 'string') { try { bodyData = JSON.parse(bodyData); } catch (e) {} }
        
        const result = await zcql.executeZCQLQuery(`SELECT total_points, full_name, streak_count, dnd_enabled, department, ROWID FROM BB_Users WHERE cliq_user_id = '${bodyData.user_id}'`);
        
        if (result.length > 0) {
            const row = result[0].BB_Users;
            let needs_break = true;
            // Check logs for break time (Simplified)
            const logRes = await zcql.executeZCQLQuery(`SELECT logged_at FROM BB_Activity_Logs WHERE cliq_user_id = '${row.ROWID}' ORDER BY logged_at DESC LIMIT 1`);
            if(logRes.length > 0) {
                if (((Date.now() - new Date(logRes[0].BB_Activity_Logs.logged_at).getTime()) / 60000) < 60) needs_break = false;
            }

            res.status(200).json({
                status: 'success',
                data: {
                    name: row.full_name,
                    points: parseInt(row.total_points) || 0,
                    level: Math.floor((parseInt(row.total_points)||0)/100) + 1,
                    progress: ((parseInt(row.total_points)||0) % 100),
                    streak: parseInt(row.streak_count) || 0,
                    dnd: row.dnd_enabled,
                    department: row.department || "",
                    needs_break: needs_break
                }
            });
        } else { res.status(200).json({ status: 'new_user' }); }
    } catch (err) { res.status(500).json({ status: 'failure' }); }
});

// 4. JOIN TEAM
app.post('/join_team', async (req, res) => {
    const appCatalyst = catalyst.initialize(req);
    const zcql = appCatalyst.zcql();
    try {
        let bodyData = req.body;
        if (typeof bodyData === 'string') { try { bodyData = JSON.parse(bodyData); } catch (e) {} }
        const res1 = await zcql.executeZCQLQuery(`SELECT ROWID FROM BB_Users WHERE cliq_user_id = '${bodyData.user_id}'`);
        if(res1.length > 0) {
            await zcql.executeZCQLQuery(`UPDATE BB_Users SET department = '${bodyData.team_name}' WHERE ROWID = '${res1[0].BB_Users.ROWID}'`);
            res.status(200).json({ status: 'success' });
        }
    } catch (err) { res.status(500).json({ status: 'failure' }); }
});

// 5. GET LEADERBOARDS
app.post('/get_leaderboard', async (req, res) => {
    const appCatalyst = catalyst.initialize(req);
    const zcql = appCatalyst.zcql();
    try {
        const res1 = await zcql.executeZCQLQuery("SELECT full_name, total_points FROM BB_Users ORDER BY total_points DESC LIMIT 5");
        let leaders = res1.map(r => ({ name: r.BB_Users.full_name, points: r.BB_Users.total_points }));
        res.status(200).json({ status: 'success', data: leaders });
    } catch (err) { res.status(500).json({ status: 'failure' }); }
});

app.post('/get_team_leaderboard', async (req, res) => {
    const appCatalyst = catalyst.initialize(req);
    const zcql = appCatalyst.zcql();
    try {
        const res1 = await zcql.executeZCQLQuery("SELECT team_name, team_score FROM BB_Teams ORDER BY team_score DESC");
        let teams = res1.map(r => ({ name: r.BB_Teams.team_name, points: r.BB_Teams.team_score }));
        res.status(200).json({ status: 'success', data: teams });
    } catch (err) { res.status(500).json({ status: 'failure' }); }
});

module.exports = app;