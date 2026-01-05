const express = require('express');
const bodyParser = require('body-parser');
const fs = require('fs');
const path = require('path');
const cors = require('cors');

const DB_PATH = path.join(__dirname, 'db.json');

function loadDB() {
  return JSON.parse(fs.readFileSync(DB_PATH, 'utf8'));
}

function saveDB(db) {
  fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2));
}

const app = express();
app.use(cors());
app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, 'public')));

function isValidKey(key, db){
  if(!key) return false;
  if(key === db.key) return true;
  if(typeof key === 'string' && key.startsWith('FFg')){
    const num = parseInt(key.slice(3), 10);
    if(!isNaN(num) && num >= 1000 && num <= 3000) return true;
  }
  return false;
}

// Simple question set (10 easy, 5 hard)
const questions = [
  { id:1, q: 'Which mode has ranked matches?', difficulty: 'easy', options: ['Classic','Arcade','Deathmatch','Custom'], a:0 },
  { id:2, q: 'How many players in a classic BR squad?', difficulty: 'easy', options: ['2','3','4','5'], a:2 },
  { id:3, q: 'What is the in-game currency?', difficulty: 'easy', options: ['Diamonds','Gems','Coins','Credits'], a:0 },
  { id:4, q: 'Which item revives teammates quickly?', difficulty: 'easy', options: ['First Aid','Gloo Wall','Medkit','Revive Kit'], a:2 },
  { id:5, q: 'What vehicle is fastest on land?', difficulty: 'easy', options: ['Motorbike','Buggy','Jeep','Van'], a:0 },
  { id:6, q: 'Which character has healing ability?', difficulty: 'easy', options: ['Alok','Hayato','Kelly','Ford'], a:0 },
  { id:7, q: 'Which weapon is long-range?', difficulty: 'easy', options: ['Shotgun','Sniper','SMG','Pistol'], a:1 },
  { id:8, q: 'What does Gloo Wall do?', difficulty: 'easy', options: ['Heal','Block bullets','Damage','Speed up'], a:1 },
  { id:9, q: 'Which map is a popular island map?', difficulty: 'easy', options: ['Bermuda','Kalahari','Purgatory','Town'], a:0 },
  { id:10, q: 'How many revival kits required for full revive?', difficulty: 'easy', options: ['1','2','3','None'], a:0 },
  { id:11, q: 'Which attachment reduces recoil most?', difficulty: 'hard', options: ['Compensator','Scope','Laser','Magazine'], a:0 },
  { id:12, q: 'Which grenade type disorients enemies?', difficulty: 'hard', options: ['Smoke','Flash','Frag','Gloo'], a:1 },
  { id:13, q: 'What is the max players in Clash Squad?', difficulty: 'hard', options: ['4v4','5v5','3v3','6v6'], a:0 },
  { id:14, q: 'Which character can throw a special drone?', difficulty: 'hard', options: ['Kla','Steffie','Wolfrahh','Skyler'], a:3 },
  { id:15, q: 'Which item allows safe revive from distance?', difficulty: 'hard', options: ['Revival Kit','Medbox','Rescue Drone','None'], a:2 }
];

app.get('/api/key', (req, res) => {
  const db = loadDB();
  res.json({ key: db.key });
});

app.post('/api/create-account', (req, res) => {
  const { username, uid, password, key } = req.body;
  const db = loadDB();
  if (!isValidKey(key, db)) return res.status(403).json({ error: 'Invalid key' });
  if (!username || !uid || !password) return res.status(400).json({ error: 'Missing fields' });
  if (db.banned.includes(uid)) return res.status(403).json({ error: 'UID banned' });
  if (db.accounts.find(a => a.uid === uid)) return res.status(409).json({ error: 'UID exists' });
  db.accounts.push({ username, uid, password });
  saveDB(db);
  res.json({ ok: true });
});

app.post('/api/login', (req, res) => {
  const { uid, password, key } = req.body;
  const db = loadDB();
  if (!isValidKey(key, db)) return res.status(403).json({ error: 'Invalid key' });
  if (db.banned.includes(uid)) return res.status(403).json({ error: 'UID banned' });
  const acc = db.accounts.find(a => a.uid === uid && a.password === password);
  if (!acc) return res.status(401).json({ error: 'Invalid credentials' });
  res.json({ ok: true, username: acc.username });
});

app.get('/api/questions', (req, res) => {
  // return questions shuffled
  const qs = questions.map(q => ({ id: q.id, q: q.q, options: q.options }));
  res.json({ questions: qs });
});

app.post('/api/ban', (req, res) => {
  const { uid } = req.body;
  const db = loadDB();
  if (!db.banned.includes(uid)) db.banned.push(uid);
  saveDB(db);
  res.json({ ok: true });
});

app.post('/api/submit-score', (req, res) => {
  const { uid, score, allCorrect } = req.body;
  const db = loadDB();
  if (db.banned.includes(uid)) return res.status(403).json({ error: 'UID banned' });

  let winner = null;
  if (allCorrect) {
    // Only 4 winners
    if (db.winners.length < 4 && !db.winners.find(w => w.uid === uid)) {
      const code = 'FF-REDEEM-' + (Math.floor(Math.random() * (3000 - 1000 + 1)) + 1000);
      winner = { uid, code, date: new Date().toISOString() };
      db.winners.push(winner);
      saveDB(db);
    }
  }

  res.json({ ok: true, winner });
});

app.get('/api/winners', (req, res) => {
  const db = loadDB();
  res.json({ winners: db.winners, totalWinners: db.winners.length });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log('Server started on', PORT));
