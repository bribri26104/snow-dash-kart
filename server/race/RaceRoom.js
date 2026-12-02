// 방 단위(최대 5명) 실시간 레이스 상태 동기화 및 3바퀴 완주 기록 관리
class RaceRoom {
  constructor(io, roomInfo, onRoomFinished) {
    this.io = io;
    this.roomId = roomInfo.roomId;
    this.label = roomInfo.label;
    this.trackKey = roomInfo.trackKey;
    this.round = roomInfo.round;
    this.onRoomFinished = onRoomFinished;

    this.players = new Map();
    roomInfo.players.forEach((p, idx) => {
      this.players.set(p.id, {
        ...p,
        gridSlot: idx,
        finished: false,
        finishTime: null,
        rank: idx + 1,
        state: null
      });
    });
    this.startedAt = Date.now();
    this.completed = false;
  }

  getRoster() {
    return Array.from(this.players.values()).map((p) => ({
      id: p.id,
      nickname: p.nickname,
      bodyId: p.bodyId,
      tireId: p.tireId,
      color: p.color,
      gridSlot: p.gridSlot,
      round1Rank: p.round1Rank || null
    }));
  }

  handleStateUpdate(socketId, payload) {
    const p = this.players.get(socketId);
    if (!p) return;
    p.state = payload;
    this.io.to(this.roomId).emit('race:peer_state', { id: socketId, ...payload });
  }

  handleItemEvent(socketId, eventData) {
    this.io.to(this.roomId).emit('race:item_event', { fromId: socketId, ...eventData });
  }

  handleFinish(socketId, finishTime) {
    const p = this.players.get(socketId);
    if (!p || p.finished) return;
    p.finished = true;
    p.finishTime = Number(finishTime) || 0;

    const finishedList = Array.from(this.players.values())
      .filter((x) => x.finished)
      .sort((a, b) => a.finishTime - b.finishTime);
    finishedList.forEach((x, idx) => { x.rank = idx + 1; });

    this.io.to(this.roomId).emit('race:standings_update', this.getSummary());

    const allDone = Array.from(this.players.values()).every((x) => x.finished);
    if (allDone && !this.completed) {
      this.completed = true;
      this.onRoomFinished(this.roomId, this.getSummary());
    }
  }

  forceFinishAll() {
    if (this.completed) return;
    const elapsedSec = Number(((Date.now() - this.startedAt) / 1000).toFixed(2));
    // 미완주 학생은 현재 주행 진행률(totalProgress) 순으로 종료 시점 기록 처리
    const unfinished = Array.from(this.players.values())
      .filter((p) => !p.finished)
      .sort((a, b) => ((b.state && b.state.totalProgress) || 0) - ((a.state && a.state.totalProgress) || 0));

    const alreadyFinishedCount = Array.from(this.players.values()).filter((p) => p.finished).length;
    unfinished.forEach((p, idx) => {
      p.finished = true;
      p.finishTime = elapsedSec;
      p.forcedFinish = true;
      p.rank = alreadyFinishedCount + idx + 1;
    });

    this.completed = true;
    const summary = this.getSummary();
    this.io.to(this.roomId).emit('race:force_finished', summary);
    this.onRoomFinished(this.roomId, summary);
  }

  removePlayer(socketId) {
    this.players.delete(socketId);
    if (this.players.size === 0 && !this.completed) {
      this.completed = true;
      this.onRoomFinished(this.roomId, this.getSummary());
    }
  }

  getSummary() {
    const list = Array.from(this.players.values()).sort((a, b) => {
      if (a.finished && !b.finished) return -1;
      if (!a.finished && b.finished) return 1;
      if (a.finished && b.finished) return a.finishTime - b.finishTime;
      return a.gridSlot - b.gridSlot;
    });
    return {
      roomId: this.roomId,
      label: this.label,
      round: this.round,
      trackKey: this.trackKey,
      results: list.map((p, idx) => ({
        id: p.id,
        nickname: p.nickname,
        bodyId: p.bodyId,
        color: p.color,
        rank: idx + 1,
        finished: p.finished,
        finishTime: p.finishTime,
        forcedFinish: !!p.forcedFinish
      }))
    };
  }
}

module.exports = RaceRoom;
