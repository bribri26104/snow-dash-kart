// 공용 조 편성 알고리즘 (최대 30명, 방당 최대 5명 균등 분할 · 1라운드 랜덤 / 2라운드 등수별 리그)
(function (global) {
  function shuffle(arr) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  /**
   * N명을 방당 최대 5명으로 균등 분할 (예: 24명 -> [5, 5, 5, 5, 4], 27명 -> [5, 5, 5, 4, 4, 4])
   */
  function computeRoomSizes(total, maxPerRoom = 5) {
    if (total <= 0) return [];
    const roomCount = Math.ceil(total / maxPerRoom);
    const base = Math.floor(total / roomCount);
    const extra = total % roomCount;
    const sizes = [];
    for (let i = 0; i < roomCount; i++) {
      sizes.push(base + (i < extra ? 1 : 0));
    }
    return sizes;
  }

  const GROUP_LABELS = ['A조', 'B조', 'C조', 'D조', 'E조', 'F조'];

  function assignRound1Random(players) {
    const list = shuffle(players.slice(0, 30));
    const sizes = computeRoomSizes(list.length, 5);
    const rooms = [];
    let cursor = 0;
    sizes.forEach((sz, idx) => {
      const members = list.slice(cursor, cursor + sz);
      cursor += sz;
      rooms.push({
        roomId: `r1_group_${idx + 1}`,
        label: `1라운드 ${GROUP_LABELS[idx] || (idx + 1) + '조'}`,
        trackKey: 'meadow_castle',
        round: 1,
        tierRank: null,
        players: members
      });
    });
    return rooms;
  }

  const LEAGUE_NAMES = [
    '1등 챔피언 리그',
    '2등 챌린저 리그',
    '3등 파이오니어 리그',
    '4등 루키 리그',
    '5등 스페셜 리그',
    '6조 보너스 리그'
  ];

  function assignRound2ByRank(players) {
    // 1라운드 등수(1등->2등->3등->4등->5등) 오름차순, 동등수 내에서는 완주 기록 빠른 순 정렬
    const sorted = [...players.slice(0, 30)].sort((a, b) => {
      const ra = a.round1Rank || 99;
      const rb = b.round1Rank || 99;
      if (ra !== rb) return ra - rb;
      return (a.round1Time || 999) - (b.round1Time || 999);
    });
    const sizes = computeRoomSizes(sorted.length, 5);
    const rooms = [];
    let cursor = 0;
    sizes.forEach((sz, idx) => {
      const members = sorted.slice(cursor, cursor + sz);
      cursor += sz;
      rooms.push({
        roomId: `r2_league_${idx + 1}`,
        label: LEAGUE_NAMES[idx] || `2라운드 ${idx + 1}리그`,
        trackKey: 'arctic_aurora',
        round: 2,
        tierRank: idx + 1,
        players: members
      });
    });
    return rooms;
  }

  function assignRound3ByRank(players) {
    // 2라운드 등수 우선(없으면 1라운드 등수), 동등수 내 완주 기록 순 정렬
    const sorted = [...players.slice(0, 30)].sort((a, b) => {
      const ra = a.round2Rank || a.round1Rank || 99;
      const rb = b.round2Rank || b.round1Rank || 99;
      if (ra !== rb) return ra - rb;
      return (a.round2Time || a.round1Time || 999) - (b.round2Time || b.round1Time || 999);
    });
    const sizes = computeRoomSizes(sorted.length, 5);
    const rooms = [];
    let cursor = 0;
    sizes.forEach((sz, idx) => {
      const members = sorted.slice(cursor, cursor + sz);
      cursor += sz;
      rooms.push({
        roomId: `r3_league_${idx + 1}`,
        label: `3R ${LEAGUE_NAMES[idx] || (idx + 1) + '리그'}`,
        trackKey: 'egypt_desert',
        round: 3,
        tierRank: idx + 1,
        players: members
      });
    });
    return rooms;
  }

  const MatchMaker = { computeRoomSizes, assignRound1Random, assignRound2ByRank, assignRound3ByRank };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = MatchMaker;
  } else {
    global.MatchMaker = MatchMaker;
  }
})(typeof window !== 'undefined' ? window : globalThis);
