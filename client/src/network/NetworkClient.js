// 클라이언트 네트워크 계층: 온라인 Socket.io 서버 연결 + 오프라인/미리보기용 24명 교실 시뮬레이터 자동 전환
(function (global) {
  const CLASSMATE_NAMES = [
    '민준', '서연', '지호', '하윤', '도윤', '지유', '서준', '수아',
    '예준', '지아', '시우', '서윤', '주원', '채원', '하준', '다은',
    '유준', '윤서', '은우', '소율', '건우', '지민', '현우'
  ];

  class NetworkClient {
    constructor(callbacks = {}) {
      this.cb = callbacks;
      this.socket = null;
      this.isOnline = false;
      this.isAdmin = false;
      this.isAdminObserver = false;
      this.myId = 'local_player';

      // 시뮬레이터 전용 상태 (최대 30명, 기본 24명 학급 구성)
      this.simPlayers = [];
      this.simPhase = 'lobby';
      this.simRound1Completed = false;
      this.simRound2Completed = false;
      this.simRound3Completed = false;
      this.simCeremonyWinners = [];
      this.simRound2Completed = false;
      this.simCeremonyWinners = [];
      this.simRooms = [];
      this.lastEmitAt = 0;
    }

    connect(profile, adminPin = null) {
      const hasLiveSocketIO = (typeof global.io === 'function')
        && window.location.protocol.startsWith('http')
        && !window.location.href.includes('about:srcdoc');

      if (hasLiveSocketIO) {
        try {
          if (!this.socket) {
            this.socket = global.io();
            this.isOnline = true;
            this.bindSocketEvents(profile, adminPin);
          } else if (adminPin !== null) {
            this.socket.emit('admin:auth', { pin: adminPin, observerOnly: true });
          } else {
            this.socket.emit('lobby:join', profile);
          }
          return;
        } catch (_e) {
          this.isOnline = false;
        }
      }

      this.isOnline = false;
      if (adminPin !== null) {
        if (String(adminPin) !== '1234') {
          if (this.cb.onAdminAuth) this.cb.onAdminAuth({ ok: false, message: '관리자 PIN 번호(기본 1234)가 올바르지 않습니다.' });
          return;
        }
        this.isAdmin = true;
        this.isAdminObserver = true;
        this.initClassroomSimulator(profile, true);
        if (this.cb.onAdminAuth) this.cb.onAdminAuth({ ok: true, observerOnly: true });
        return;
      }
      this.isAdminObserver = false;
      this.initClassroomSimulator(profile, false);
    }

    bindSocketEvents(profile, adminPin = null) {
      this.socket.on('connect', () => {
        this.myId = this.socket.id;
        if (adminPin !== null) {
          this.socket.emit('admin:auth', { pin: adminPin, observerOnly: true });
        } else {
          this.socket.emit('lobby:join', profile);
        }
      });
      this.socket.on('lobby:state', (state) => {
        if (this.cb.onLobbyState) this.cb.onLobbyState(state, true);
      });
      this.socket.on('admin:auth_ok', (res) => {
        this.isAdmin = !!res.ok;
        if (res.ok && res.observerOnly) this.isAdminObserver = true;
        if (this.cb.onAdminAuth) this.cb.onAdminAuth(res);
      });
      this.socket.on('ceremony:open', (data) => {
        if (this.cb.onCeremonyOpen) this.cb.onCeremonyOpen(data);
      });
      this.socket.on('race:start', (payload) => {
        if (this.cb.onRaceStart) this.cb.onRaceStart(payload);
      });
      this.socket.on('race:peer_state', (peer) => {
        if (peer.id !== this.myId && this.cb.onPeerState) this.cb.onPeerState(peer);
      });
      this.socket.on('race:item_event', (ev) => {
        if (ev.fromId !== this.myId && this.cb.onPeerItemEvent) this.cb.onPeerItemEvent(ev);
      });
      this.socket.on('race:standings_update', (summary) => {
        if (this.cb.onStandingsUpdate) this.cb.onStandingsUpdate(summary);
      });
      this.socket.on('race:force_finished', (summary) => {
        if (this.cb.onForceFinished) this.cb.onForceFinished(summary);
      });
      this.socket.on('lobby:return_all', (info) => {
        if (this.cb.onReturnLobby) this.cb.onReturnLobby(info);
      });
      this.socket.on('lobby:error', (err) => {
        if (this.cb.onError) this.cb.onError(err.message || '오류가 발생했습니다.');
      });
      this.socket.on('lobby:kicked', (info) => {
        if (this.cb.onError) this.cb.onError(info.message || '대기실에서 퇴장되었습니다.');
      });
    }

    initClassroomSimulator(profile, observerOnly = false) {
      this.myId = observerOnly ? 'admin_observer' : 'local_player';
      this.simPhase = 'lobby';
      this.simRound1Completed = false;
      this.isAdmin = true;
      this.isAdminObserver = !!observerOnly;

      const me = {
        id: this.myId,
        nickname: profile.nickname || '스피드왕',
        bodyId: profile.bodyId || 'classic',
        tireId: profile.tireId || 'slick',
        color: profile.color || '#ef4444',
        ready: true,
        isBot: false,
        round1Rank: null,
        round1Time: null,
        round2Rank: null,
        round2Time: null
      };

      const bots = CLASSMATE_NAMES.map((name, idx) => {
        const b = KART_BODIES[idx % KART_BODIES.length];
        const t = KART_TIRES[idx % KART_TIRES.length];
        const col = PAINT_PALETTE[(idx + 2) % PAINT_PALETTE.length];
        return {
          id: `bot_${idx + 1}`,
          nickname: name,
          bodyId: b.id,
          tireId: t.id,
          color: col,
          ready: true,
          isBot: true,
          round1Rank: null,
          round1Time: null,
          round2Rank: null,
          round2Time: null
        };
      });

      this.simPlayers = observerOnly ? [...bots] : [me, ...bots];
      this.emitSimLobby();
    }

    updateProfile(profile) {
      if (this.isOnline && this.socket) {
        this.socket.emit('lobby:join', profile);
      } else {
        const me = this.simPlayers.find((p) => p.id === this.myId);
        if (me) {
          me.nickname = profile.nickname;
          me.bodyId = profile.bodyId;
          me.tireId = profile.tireId;
          me.color = profile.color;
        }
        this.emitSimLobby();
      }
    }

    authAdmin(pin, observerOnly = true) {
      if (this.isOnline && this.socket) {
        this.socket.emit('admin:auth', { pin, observerOnly });
      } else {
        const ok = String(pin) === '1234';
        this.isAdmin = ok;
        if (this.cb.onAdminAuth) this.cb.onAdminAuth({ ok, message: ok ? '' : 'PIN 번호(1234)를 확인하세요.' });
      }
    }

    kickPlayer(targetId) {
      if (targetId === this.myId) return;
      if (this.isOnline && this.socket) {
        this.socket.emit('admin:kick', { targetId });
      } else {
        this.simPlayers = this.simPlayers.filter((p) => p.id !== targetId);
        this.emitSimLobby();
      }
    }

    startRound(roundNum) {
      if (this.isOnline && this.socket) {
        this.socket.emit(roundNum === 3 ? 'admin:start_round3' : (roundNum === 2 ? 'admin:start_round2' : 'admin:start_round1'));
        return;
      }
      // 시뮬레이터: 공용 MatchMaker로 24명 조 편성 (1라운드 랜덤 / 2라운드 등수별)
      const rooms = roundNum === 3
        ? MatchMaker.assignRound3ByPromotion(this.simPlayers)
        : (roundNum === 2 ? MatchMaker.assignRound2ByRank(this.simPlayers) : MatchMaker.assignRound1Random(this.simPlayers));
      if (roundNum === 2) {
        rooms.forEach((rm) => {
          rm.players.forEach((bp) => {
            const p = this.simPlayers.find((x) => x.id === bp.id);
            if (p) {
              p.round2Tier = rm.tierRank;
              p.round2TeamSize = rm.players.length;
            }
          });
        });
      }
      this.simRooms = rooms;
      this.simPhase = roundNum === 3 ? 'round3' : (roundNum === 2 ? 'round2' : 'round1');

      this.emitSimLobby();
      if (this.isAdminObserver) {
        // 관리자 전용 시뮬레이션: 레이스에 참가하지 않고 실시간 관전/강제종료 대시보드 유지!
        return;
      }
      const myRoom = rooms.find((r) => r.players.some((p) => p.id === this.myId)) || rooms[0];
      const roster = myRoom.players.map((p, idx) => ({
        ...p,
        gridSlot: idx
      }));
      if (this.cb.onRaceStart) {
        this.cb.onRaceStart({
          roomId: myRoom.roomId,
          label: myRoom.label,
          round: myRoom.round,
          trackKey: myRoom.trackKey,
          roster
        });
      }
    }

    reportSimRoomResults(roundNum, myRoomId, roomResults) {
      if (this.isOnline) return;
      roomResults.forEach((res) => {
        const p = this.simPlayers.find((x) => x.id === res.id);
        if (!p) return;
        const tVal = res.finishTime || (95 + res.rank * 3.1);
        if (roundNum === 1) { p.round1Rank = res.rank; p.round1Time = tVal; }
        else if (roundNum === 2) { p.round2Rank = res.rank; p.round2Time = tVal; }
        else if (roundNum === 3) { p.round3Rank = res.rank; p.round3Time = tVal; }
      });

      this.simRooms.forEach((rm) => {
        if (rm.roomId === myRoomId) return;
        const shuffled = [...rm.players].sort(() => Math.random() - 0.5);
        shuffled.forEach((bp, idx) => {
          const p = this.simPlayers.find((x) => x.id === bp.id);
          if (!p) return;
          const t = Number((82 + idx * (2.2 + Math.random() * 2.4) + Math.random() * 4).toFixed(2));
          if (roundNum === 1) { p.round1Rank = idx + 1; p.round1Time = t; }
          else if (roundNum === 2) { p.round2Rank = idx + 1; p.round2Time = t; }
          else if (roundNum === 3) { p.round3Rank = idx + 1; p.round3Time = t; }
        });
      });

      if (roundNum === 1) {
        this.simRound1Completed = true;
      } else if (roundNum === 2) {
        this.simRound2Completed = true;
        MatchMaker.computePromotionRelegation(this.simPlayers);
      } else if (roundNum === 3) {
        this.simRound3Completed = true;
        this.simCeremonyWinners = this.simRooms.map((rm) => {
          let winner = null;
          if (rm.roomId === myRoomId && roomResults.length > 0) {
            const top = roomResults[0];
            winner = {
              roomId: rm.roomId,
              leagueLabel: rm.label,
              isGrandChampion: rm.tierRank === 1,
              id: top.id,
              nickname: top.nickname,
              bodyId: (this.simPlayers.find((x) => x.id === top.id) || {}).bodyId || 'classic',
              color: top.color,
              finishTime: top.finishTime,
              forcedFinish: !!top.forcedFinish
            };
          } else {
            const members = rm.players
              .map((bp) => this.simPlayers.find((x) => x.id === bp.id))
              .filter(Boolean)
              .sort((a, b) => (a.round3Rank || 99) - (b.round3Rank || 99));
            const top = members[0];
            if (top) {
              winner = {
                roomId: rm.roomId,
                leagueLabel: rm.label,
                isGrandChampion: rm.tierRank === 1,
                id: top.id,
                nickname: top.nickname,
                bodyId: top.bodyId,
                color: top.color,
                finishTime: top.round3Time,
                forcedFinish: false
              };
            }
          }
          return winner;
        }).filter(Boolean);
      }
    }

    forceFinishRound() {
      if (this.isOnline && this.socket) {
        this.socket.emit('admin:force_finish');
      } else if (this.isAdminObserver) {
        const roundNum = this.simPhase === 'round3' ? 3 : (this.simPhase === 'round2' ? 2 : 1);
        this.reportSimRoomResults(roundNum, '__none__', []);
        this.simPhase = 'lobby';
        this.emitSimLobby();
      } else if (this.cb.onForceFinished) {
        this.cb.onForceFinished(null);
      }
    }

    openCeremonyForAll() {
      if (this.isOnline && this.socket && this.isAdmin) {
        this.socket.emit('admin:open_ceremony');
      }
    }

    returnToLobby() {
      if (this.isOnline && this.socket) {
        if (this.isAdmin) this.socket.emit('admin:return_lobby');
        else if (this.cb.onReturnLobby) this.cb.onReturnLobby({ round1Completed: this.simRound1Completed });
      } else {
        this.simPhase = 'lobby';
        this.emitSimLobby();
        if (this.cb.onReturnLobby) this.cb.onReturnLobby({ round1Completed: this.simRound1Completed });
      }
    }

    resetTournament() {
      if (this.isOnline && this.socket) {
        this.socket.emit('admin:reset');
      } else {
        this.simRound1Completed = false;
        this.simRound2Completed = false;
        this.simRound3Completed = false;
        this.simCeremonyWinners = [];
        this.simPhase = 'lobby';
        this.simPlayers.forEach((p) => {
          p.round1Rank = null;
          p.round1Time = null;
          p.round2Rank = null;
          p.round2Time = null;
          p.round2Tier = null;
          p.round2TeamSize = null;
          p.round3Tier = null;
          p.promoStatus = null;
          p.round3Rank = null;
          p.round3Time = null;
        });
        this.emitSimLobby();
      }
    }

    sendRaceState(state) {
      if (!this.isOnline || !this.socket) return;
      const now = performance.now();
      if (now - this.lastEmitAt < 50) return; // 20Hz 쓰로틀링
      this.lastEmitAt = now;
      this.socket.emit('race:state', state);
    }

    sendItemEvent(ev) {
      if (this.isOnline && this.socket) {
        this.socket.emit('race:item', ev);
      }
    }

    sendFinish(finishTime) {
      if (this.isOnline && this.socket) {
        this.socket.emit('race:finish', { finishTime });
      }
    }

    emitSimLobby() {
      if (this.cb.onLobbyState) {
        this.cb.onLobbyState({
          phase: this.simPhase,
          round1Completed: this.simRound1Completed,
          round2Completed: this.simRound2Completed,
          round3Completed: this.simRound3Completed,
          ceremonyWinners: this.simCeremonyWinners,
          maxPlayers: 30,
          players: this.simPlayers,
          rooms: this.simRooms
        }, false);
      }
    }
  }

  global.NetworkClient = NetworkClient;
})(window);
