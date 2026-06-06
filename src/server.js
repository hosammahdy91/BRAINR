const express = require('express');
const cors = require('cors');
const http = require('http');
const WebSocket = require('ws');
require('dotenv').config();

const app = express();
const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

app.use(cors());
app.use(express.json());

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/questions', require('./routes/questions'));

// WebSocket — PvP الفوري
const matchmaker = require('./game/matchmaker');
wss.on('connection', (ws) => {
  console.log('🎮 Player connected');
  ws.on('message', (msg) => matchmaker.handle(ws, JSON.parse(msg), wss));
  ws.on('close', () => matchmaker.disconnect(ws));
});

app.get('/api/health', (req, res) => {
  res.json({ status: 'BRAINR is alive 🧠', time: new Date() });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`🚀 BRAINR server running on http://localhost:${PORT}`);
});
