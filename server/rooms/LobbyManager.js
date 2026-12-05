// 최대 30명 학급 대기실, 교사(관리자) 제어, 1라운드 랜덤전 -> 전원 복귀 -> 2라운드 등수별 리그전 오케스트레이션
const MatchMaker = require('../../shared/matchmaker');
const RaceRoom = require('../race/RaceRoom');

class LobbyManager {
  constructor(io, adminPin = '1234') {
    this.io = io;
    this.adminPin = String(adminPin);
    this.maxPlayers = 30;
    this.phase = 'lobby'; // 'lobby' | 'round1' | 'round2'
    this.round1Completed = false;
    this.round2Completed = false;
    this.ceremonyWinners = [];
    this.players = new Map();
    this.activeRooms = new Map();
    this.admins = new Set();
  }

  broadcastLobbyState() {
    const playerList = Array.from(this.players.values()).map((p) => ({
      id: p.id,
      nickname: p.nickname,
      bodyId: p.bodyId,
      tireId: p.tireId,
      color: p.color,
      ready: p.ready,
      roomId: p.roomId,
      round1Rank: p.round1Rank,
      round1Time: p.round1Time,
      round2Rank: p.round2Rank,
      round2Time: p.round2Time
    }));
    const roomSummaries = Array.from(this.activeRooms.values()).map((r) => r.getSummary());
    this.io.emit('lobby:state', {
      phase: this.phase,
      round1Completed: this.round1Completed,
      round2Completed: this.round2Completed,
      ceremonyWinners: this.ceremonyWinners,
      maxPlayers: this.maxPlayers,
      players: playerList,
      rooms: roomSummaries
    });
  }

  joinLobby(socket, profile) {
    if (this.players.size >= this.maxPlayers && !this.players.has(socket.id)) {
      socket.emit('lobby:error', { message: '대기실 정원(30명)이 가득 찼습니다.' });
      return;
    }
    const existing = this.players.get(socket.id);
    this.players.set(socket.id, {
      id: socket.id,
      nickname: String(profile.nickname || '학생').slice(0, 10),
      bodyId: profile.bodyId || 'classic',
      tireId: profile.tireId || 'slick',
      color: profile.color || '#ef4444',
      ready: true,
      roomId: existing ? existing.roomId : null,
      round1Rank: existing ? existing.round1Rank : null,
      round1Time: existing ? existing.round1Time : null,
      round2Rank: existing ? existing.round2Rank : null,
      round2Time: existing ? existing.round2Time : null
    });
    socket.join('global_lobby');
    this.broadcastLobbyState();
  }

  verifyAdmin(socket, pin, observerOnly = false) {
    if (String(pin) === this.adminPin) {
      this.admins.add(socket.id);
      socket.join('global_lobby');
      // 관리자 전용 모드: 레이싱 참가자 목록(this.players)에서 제외하여 관리·중계만 수행!
      if (observerOnly || this.players.has(socket.id)) {
        this.players.delete(socket.id);
      }
      socket.emit('admin:auth_ok', { ok: true, observerOnly: true });
      this.broadcastLobbyState();
    } else {
      socket.emit('admin:auth_ok', { ok: false, message: '관리자 PIN 번호가 올바르지 않습니다.' });
    }
  }

  startRound(socket, roundNum) {
    if (!this.admins.has(socket.id)) {
      socket.emit('lobby:error', { message: '관리자 권한이 필요합니다.' });
      return;
    }
    const allPlayers = Array.from(this.players.values());
    if (allPlayers.length === 0) return;

    this.activeRooms.clear();
    const assigned = roundNum === 3
      ? MatchMaker.assignRound3ByRank(allPlayers)
      : (roundNum === 2 ? MatchMaker.assignRound2ByRank(allPlayers) : MatchMaker.assignRound1Random(allPlayers));

    this.phase = roundNum === 3 ? 'round3' : (roundNum === 2 ? 'round2' : 'round1');

    assigned.forEach((info) => {
      const room = new RaceRoom(this.io, info, (roomId, summary) => {
        this.onRoomCompleted(roomId, summary);
      });
      this.activeRooms.set(info.roomId, room);

      info.players.forEach((p) => {
        const stored = this.players.get(p.id);
        if (stored) stored.roomId = info.roomId;
        const sock = this.io.sockets.sockets.get(p.id);
        if (sock) {
          sock.join(info.roomId);
          sock.emit('race:start', {
            roomId: info.roomId,
            label: info.label,
            round: info.round,
            trackKey: info.trackKey,
            roster: room.getRoster()
          });
        }
      });
    });

    this.broadcastLobbyState();
  }

  onRoomCompleted(roomId, summary) {
    summary.results.forEach((res) => {
      const p = this.players.get(res.id);
      if (!p) return;
      if (summary.round === 1) {
        p.round1Rank = res.rank;
        p.round1Time = res.finishTime;
      } else {
        p.round2Rank = res.rank;
        p.round2Time = res.finishTime;
      }
    });

    if ((summary.round === 2 || summary.round === 3) && summary.results.length > 0) {
      const champ = summary.results[0];
      const existingIdx = this.ceremonyWinners.findIndex((w) => w.roomId === summary.roomId);
      const entry = {
        roomId: summary.roomId,
        leagueLabel: summary.label,
        isGrandChampion: summary.roomId === 'r2_league_1' || summary.roomId === 'r3_league_1',
        id: champ.id,
        nickname: champ.nickname,
        bodyId: champ.bodyId,
        color: champ.color,
        finishTime: champ.finishTime,
        forcedFinish: !!champ.forcedFinish
      };
      if (existingIdx >= 0) this.ceremonyWinners[existingIdx] = entry;
      else this.ceremonyWinners.push(entry);
      this.ceremonyWinners.sort((a, b) => a.roomId.localeCompare(b.roomId));
    }

    const allRoomsDone = Array.from(this.activeRooms.values()).every((r) => r.completed);
    if (allRoomsDone) {
      if (summary.round === 1) this.round1Completed = true;
      if (summary.round === 2 || summary.round === 3) this.round2Completed = true;
      setTimeout(() => this.returnAllToLobby(), 4000);
    }
    this.broadcastLobbyState();
  }

  returnAllToLobby() {
    // 아직 완주하지 못한 방이 남아 있으면 강제 종료로 현재 시점 등수·기록을 먼저 확정!
    const prevPhase = this.phase;
    this.activeRooms.forEach((room) => {
      if (!room.completed) room.forceFinishAll();
    });
    if (prevPhase === 'round1') this.round1Completed = true;
    if (prevPhase === 'round2' || prevPhase === 'round3') this.round2Completed = true;

    this.phase = 'lobby';
    this.players.forEach((p) => {
      if (p.roomId) {
        const sock = this.io.sockets.sockets.get(p.id);
        if (sock) sock.leave(p.roomId);
        p.roomId = null;
      }
    });
    this.activeRooms.clear();
    this.io.emit('lobby:return_all', {
      round1Completed: this.round1Completed,
      round2Completed: this.round2Completed
    });
    this.broadcastLobbyState();
  }

  kickPlayer(socket, targetId) {
    if (!this.admins.has(socket.id)) return;
    const targetSock = this.io.sockets.sockets.get(targetId);
    if (targetSock) {
      targetSock.emit('lobby:kicked', { message: '관리자에 의해 대기실에서 퇴장되었습니다.' });
      targetSock.disconnect(true);
    }
    this.handleDisconnect(targetId);
  }

  forceFinishCurrentRound(socket) {
    if (!this.admins.has(socket.id)) return;
    const prevPhase = this.phase;
    this.activeRooms.forEach((room) => {
      if (!room.completed) room.forceFinishAll();
    });
    if (prevPhase === 'round1') this.round1Completed = true;
    if (prevPhase === 'round2' || prevPhase === 'round3') this.round2Completed = true;
    this.broadcastLobbyState();
  }

  openCeremonyForAll(socket) {
    if (!this.admins.has(socket.id)) return;
    this.io.emit('ceremony:open', { winners: this.ceremonyWinners });
  }

  resetTournament(socket) {
    if (!this.admins.has(socket.id)) return;
    this.round1Completed = false;
    this.round2Completed = false;
    this.ceremonyWinners = [];
    this.players.forEach((p) => {
      p.round1Rank = null;
      p.round1Time = null;
      p.round2Rank = null;
      p.round2Time = null;
    });
    this.returnAllToLobby();
  }

  routeRaceState(socket, payload) {
    const p = this.players.get(socket.id);
    if (!p || !p.roomId) return;
    const room = this.activeRooms.get(p.roomId);
    if (room) room.handleStateUpdate(socket.id, payload);
  }

  routeItemEvent(socket, eventData) {
    const p = this.players.get(socket.id);
    if (!p || !p.roomId) return;
    const room = this.activeRooms.get(p.roomId);
    if (room) room.handleItemEvent(socket.id, eventData);
  }

  routeFinish(socket, finishTime) {
    const p = this.players.get(socket.id);
    if (!p || !p.roomId) return;
    const room = this.activeRooms.get(p.roomId);
    if (room) {
      room.handleFinish(socket.id, finishTime);
      this.broadcastLobbyState();
    }
  }

  handleDisconnect(socketId) {
    const p = this.players.get(socketId);
    if (p && p.roomId) {
      const room = this.activeRooms.get(p.roomId);
      if (room) room.removePlayer(socketId);
    }
    this.players.delete(socketId);
    this.admins.delete(socketId);
    this.broadcastLobbyState();
  }
}

module.exports = LobbyManager;
