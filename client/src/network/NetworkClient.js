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
      this.myId = 'local_player';

      // 시뮬레이터 전용 상태 (최대 30명, 기본 24명 학급 구성)
      this.simPlayers = [];
      this.simPhase = 'lobby';
      this.simRound1Completed = false;
      this.simRound2Completed = false;
      this.simCeremonyWinners = [];
      this.simRooms = [];
      this.lastEmitAt = 0;
    }

    connect(profile) {
      // 실제 Socket.io 서버가 제공하는 환경인지 감지
      const hasLiveSocketIO = (typeof global.io === 'function')
        && window.location.protocol.startsWith('http')
        && !window.location.href.includes('about:srcdoc');

      if (hasLiveSocketIO) {
        try {
          this.socket = global.io();
          this.isOnline = true;
          this.bindSocketEvents(profile);
          return;
        } catch (_e) {
          this.isOnline = false;
        }
      }

      // 미리보기/단독 실행 환경에서는 24명 학급 시뮬레이션 모드로 자동 동작
      this.isOnline = false;
      this.initClassroomSimulator(profile);
    }

    bindSocketEvents(profile) {
      this.socket.on('connect', () => {
        this.myId = this.socket.id;
        this.socket.emit('lobby:join', profile);
      });
      this.socket.on('lobby:state', (state) => {
        if (this.cb.onLobbyState) this.cb.onLobbyState(state, true);
      });
      this.socket.on('admin:auth_ok', (res) => {
        this.isAdmin = !!res.ok;
        if (this.cb.onAdminAuth) this.cb.onAdminAuth(res);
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

    initClassroomSimulator(profile) {
      this.myId = 'local_player';
      this.simPhase = 'lobby';
      this.simRound1Completed = false;
      this.isAdmin = true; // 미리보기에서는 교사 관리자 버튼을 바로 체험할 수 있게 기본 활성화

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

      this.simPlayers = [me, ...bots]; // 총 24명 (5·5·5·5·4 5개 조)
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

    authAdmin(pin) {
      if (this.isOnline && this.socket) {
        this.socket.emit('admin:auth', { pin });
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
        this.socket.emit(roundNum === 2 ? 'admin:start_round2' : 'admin:start_round1');
        return;
      }
      // 시뮬레이터: 공용 MatchMaker로 24명 조 편성 (1라운드 랜덤 / 2라운드 등수별)
      const rooms = roundNum === 2
        ? MatchMaker.assignRound2ByRank(this.simPlayers)
        : MatchMaker.assignRound1Random(this.simPlayers);
      this.simRooms = rooms;
      this.simPhase = roundNum === 2 ? 'round2' : 'round1';

      const myRoom = rooms.find((r) => r.players.some((p) => p.id === this.myId)) || rooms[0];
      const roster = myRoom.players.map((p, idx) => ({
        ...p,
        gridSlot: idx
      }));
      this.emitSimLobby();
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
      // 내 방 결과 저장
      roomResults.forEach((res) => {
        const p = this.simPlayers.find((x) => x.id === res.id);
        if (!p) return;
        if (roundNum === 1) {
          p.round1Rank = res.rank;
          p.round1Time = res.finishTime || (95 + res.rank * 3.1);
        } else {
          p.round2Rank = res.rank;
          p.round2Time = res.finishTime || (95 + res.rank * 3.1);
        }
      });
      // 다른 4개 조의 학급 친구들 경기 결과도 현실적인 기록으로 집계
      this.simRooms.forEach((rm) => {
        if (rm.roomId === myRoomId) return;
        const shuffled = [...rm.players].sort(() => Math.random() - 0.5);
        shuffled.forEach((bp, idx) => {
          const p = this.simPlayers.find((x) => x.id === bp.id);
          if (!p) return;
          const t = 82 + idx * (2.2 + Math.random() * 2.4) + Math.random() * 4;
          if (roundNum === 1) {
            p.round1Rank = idx + 1;
            p.round1Time = Number(t.toFixed(2));
          } else {
            p.round2Rank = idx + 1;
            p.round2Time = Number(t.toFixed(2));
          }
        });
      });
      if (roundNum === 1) {
        this.simRound1Completed = true;
      } else if (roundNum === 2) {
        this.simRound2Completed = true;
        // 2라운드 각 리그별 1등 우승자 집계 (1라운드 1등 팀 리그 우승자가 최고 대상!)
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
              .sort((a, b) => (a.round2Rank || 99) - (b.round2Rank || 99));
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
                finishTime: top.round2Time,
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
      } else if (this.cb.onForceFinished) {
        this.cb.onForceFinished(null);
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
        this.simCeremonyWinners = [];
        this.simPhase = 'lobby';
        this.simPlayers.forEach((p) => {
          p.round1Rank = null;
          p.round1Time = null;
          p.round2Rank = null;
          p.round2Time = null;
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
