const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_FILE = path.join(__dirname, 'data.json');

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

function loadData() {
  try {
    if (fs.existsSync(DATA_FILE)) return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
  } catch (e) {}
  return { rooms: {} };
}
function saveData(data) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
}

// Create a new couple room
app.post('/api/room/create', (req, res) => {
  const { name } = req.body || {};
  if (!name) return res.status(400).json({ error: 'Nama wajib diisi' });
  const code = Math.random().toString(36).slice(2, 8).toUpperCase();
  const data = loadData();
  data.rooms[code] = { code, partners: [name], messages: [], created: Date.now() };
  saveData(data);
  res.json({ code, name });
});

// Join existing room
app.post('/api/room/join', (req, res) => {
  const { code, name } = req.body || {};
  if (!code || !name) return res.status(400).json({ error: 'Kode dan nama wajib diisi' });
  const data = loadData();
  const room = data.rooms[code.toUpperCase()];
  if (!room) return res.status(404).json({ error: 'Kode tidak ditemukan' });
  if (!room.partners.includes(name)) room.partners.push(name);
  saveData(data);
  res.json({ code: room.code, name, partners: room.partners });
});

// Send message
app.post('/api/message', (req, res) => {
  const { code, from, text } = req.body || {};
  if (!code || !from || !text) return res.status(400).json({ error: 'Data tidak lengkap' });
  const data = loadData();
  const room = data.rooms[code.toUpperCase()];
  if (!room) return res.status(404).json({ error: 'Ruangan tidak ditemukan' });
  const msg = { id: Date.now() + Math.random(), from, text, time: Date.now() };
  room.messages.push(msg);
  saveData(data);
  res.json(msg);
});

// Get messages (polling)
app.get('/api/messages', (req, res) => {
  const { code, since } = req.query;
  if (!code) return res.status(400).json({ error: 'Kode wajib diisi' });
  const data = loadData();
  const room = data.rooms[(code || '').toUpperCase()];
  if (!room) return res.status(404).json({ error: 'Ruangan tidak ditemukan' });
  let msgs = room.messages;
  if (since) msgs = msgs.filter(m => m.time > Number(since));
  res.json({ messages: msgs, partners: room.partners });
});

app.listen(PORT, () => console.log(`Couple App running on http://localhost:${PORT}`));
