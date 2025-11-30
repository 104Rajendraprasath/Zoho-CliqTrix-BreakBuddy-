# 🏆 BreakBuddy Pro - Gamified Wellness Tracker for Zoho Cliq

### **Tagline**
*"Making remote work healthier, one pixel at a time."*

---

## 🚨 Submission Note (Important)
**Please Note:** Due to a persistent UI error in the Zoho Developer Console (infinite loading on Firefox/Chrome in my region), I was unable to generate the final "Installation Link" via the Extension Bundle interface.

However, the **source code provided here is fully functional**. The architecture includes a live Zoho Catalyst backend, ZCQL Database, and Deluge frontend scripts that have been tested and verified locally. The demo video showcases the working logic.

---

## 💡 The Solution
**BreakBuddy Pro** fights sedentary work habits by turning wellness into a game inside Zoho Cliq.
*   **Track Habits:** Log Water, Walking, and Stretching directly from the Chat or Widget.
*   **Earn XP:** Get points for every healthy action.
*   **Department Wars:** A Team Leaderboard that pits departments (Engineering vs. Sales) against each other.
*   **Smart Alerts:** An automated Cron job detects inactivity and sends reminders only when needed.
*   **Anti-Cheat System:** Backend logic prevents spamming buttons for points.

## ✨ Key Features
1.  **Interactive Dashboard:** A Widget with Tabs (Home, Teams, Leaderboard, Badges) showing live stats.
2.  **Instant Feedback:** Optimistic UI updates score & streaks immediately upon button clicks.
3.  **Streak System:** Tracks daily consistency to keep users hooked.
4.  **Do Not Disturb (DND):** Users can mute the bot during meetings directly from the widget.

## 🛠️ Tech Stack
*   **Frontend:** Zoho Cliq (Widgets, Commands, Deluge).
*   **Backend:** Zoho Catalyst (Node.js Express, ZCQL, Cron, Webhooks).
*   **Database:** Catalyst Data Store.

## 📂 Repository Structure
*   `/backend` - Node.js logic for Points, Streaks, and Teams.
*   `/frontend` - Deluge scripts for Widget handling and Button interactions.
*   `/database` - Schema definitions.

![alt text](<Screenshot from 2025-11-30 18-58-49.png>) ![alt text](<Screenshot from 2025-11-30 18-58-46.png>) ![alt text](<Screenshot from 2025-11-30 18-58-43.png>) ![alt text](<Screenshot from 2025-11-30 18-58-40.png>) ![alt text](<Screenshot from 2025-11-30 17-36-17.png>) ![alt text](<Screenshot from 2025-11-30 17-01-45.png>) ![alt text](<Screenshot from 2025-11-30 16-56-43.png>)