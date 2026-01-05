# Free Fire Quiz Panel

Quick dev server for the Free Fire Quiz panel (accounts, quiz, ban on minimize/time expiry, winners & redeem codes).

Run locally

```bash
# install deps
npm install

# start server
npm start

# open in browser
http://localhost:3000
```

API & key

- The server stores data in `db.json`. A shared quiz key is in `db.json` under `key` (default: `FF-KEY-2026`).
- You can GET `/api/key` to retrieve the key programmatically.

Notes

- UID bans are persisted in `db.json` (field `banned`). Banned UIDs cannot login.
- If a user minimizes or switches away during the quiz, the client triggers `/api/ban` and redirects the user.
- Timer is 2 minutes; if time expires the user is banned.
- Only the first 4 players who complete with all correct answers will receive a redeem code.
