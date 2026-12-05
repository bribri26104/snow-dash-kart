// 실시간 멀티플레이어 Express + Socket.io 서버 (최대 30명 대기실 / 방당 5명 레이스)
const express = require('express');
const http = require('http');
const path = require('path');
const { Server } = require('socket.io');
const LobbyManager = require('./rooms/LobbyManager');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: '*' }
});

const PORT = process.env.PORT || 3000;
const ADMIN_PIN = process.env.ADMIN_PIN || '1234';

app.use('/shared', express.static(path.join(__dirname, '../shared')));
app.use(express.static(path.join(__dirname, '../client')));

const lobby = new LobbyManager(io, ADMIN_PIN);

app.get('/health', (_req, res) => {
  res.json({
    ok: true,
    stage: 3,
    phase: lobby.phase,
    playersOnline: lobby.players.size,
    maxLobbyPlayers: lobby.maxPlayers
  });
});

io.on('connection', (socket) => {
  socket.on('lobby:join', (profile) => lobby.joinLobby(socket, profile || {}));
  socket.on('admin:auth', ({ pin, observerOnly }) => lobby.verifyAdmin(socket, pin, !!observerOnly));
  socket.on('admin:open_ceremony', () => lobby.openCeremonyForAll(socket));
  socket.on('admin:start_round1', () => lobby.startRound(socket, 1));
  socket.on('admin:start_round2', () => lobby.startRound(socket, 2));
  socket.on('admin:start_round3', () => lobby.startRound(socket, 3));
  socket.on('admin:return_lobby', () => {
    if (lobby.admins.has(socket.id)) lobby.returnAllToLobby();
  });
  socket.on('admin:kick', ({ targetId }) => lobby.kickPlayer(socket, targetId));
  socket.on('admin:force_finish', () => lobby.forceFinishCurrentRound(socket));
  socket.on('admin:reset', () => lobby.resetTournament(socket));

  socket.on('race:state', (payload) => lobby.routeRaceState(socket, payload));
  socket.on('race:item', (eventData) => lobby.routeItemEvent(socket, eventData));
  socket.on('race:finish', ({ finishTime }) => lobby.routeFinish(socket, finishTime));

  socket.on('disconnect', () => lobby.handleDisconnect(socket.id));
});

server.listen(PORT, () => {
  console.log(`Snow Dash Kart (Stage 3 Multiplayer) running at http://localhost:${PORT}`);
  console.log(`Admin PIN: ${ADMIN_PIN}`);
});
