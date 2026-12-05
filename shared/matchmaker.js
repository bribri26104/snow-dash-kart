// 공용 조 편성 알고리즘 (최대 30명, 방당 최대 5명 균등 분할 · 1R 랜덤 / 2R 등수별 / 3R 승강전)
(function (global) {
  function shuffle(arr) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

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

  /**
   * 2라운드 결과 기반 승강전 계산:
   * - 각 팀 1등 -> 한 단계 위 팀으로 승격 (최상위 1리그 1등은 1리그 유지)
   * - 각 팀 꼴찌 -> 한 단계 아래 팀으로 강등 (가장 아래 단계 팀 꼴찌는 그대로 유지)
   * - 그 외 중간 등수 -> 현재 팀 유지
   */
  function computePromotionRelegation(players) {
    const list = players.slice(0, 30);
    if (list.length === 0) return [];
    const fallbackSizes = computeRoomSizes(list.length, 5);
    const maxTier = Math.max(
      fallbackSizes.length,
      ...list.map((p) => p.round2Tier || 1)
    );

    // 팀별 인원수 집계 (round2TeamSize 누락 대비)
    const tierCounts = {};
    list.forEach((p) => {
      const t = p.round2Tier || maxTier;
      tierCounts[t] = (tierCounts[t] || 0) + 1;
    });

    return list.map((p) => {
      const curTier = p.round2Tier || maxTier;
      const teamSize = p.round2TeamSize || tierCounts[curTier] || 1;
      const r2Rank = p.round2Rank || teamSize;

      let targetTier = curTier;
      let promoStatus = 'stay';

      if (r2Rank === 1) {
        if (curTier > 1) {
          targetTier = curTier - 1;
          promoStatus = 'up';
        }
      } else if (teamSize > 1 && r2Rank >= teamSize) {
        if (curTier < maxTier) {
          targetTier = curTier + 1;
          promoStatus = 'down';
        }
      }

      p.round3Tier = targetTier;
      p.promoStatus = promoStatus;
      return { player: p, targetTier, promoStatus };
    });
  }

  function assignRound3ByPromotion(players) {
    const list = players.slice(0, 30);
    if (list.length === 0) return [];
    computePromotionRelegation(list);

    const maxTier = Math.max(1, ...list.map((p) => p.round3Tier || 1));
    const buckets = Array.from({ length: maxTier }, () => []);
    list.forEach((p) => {
      const idx = Math.max(0, Math.min(maxTier - 1, (p.round3Tier || maxTier) - 1));
      buckets[idx].push(p);
    });

    // 각 티어 내부 정렬 (승격자/상위기록 우선) 및 방당 최대 5명 초과 시 안전 분배
    for (let i = 0; i < buckets.length; i++) {
      buckets[i].sort((a, b) => (a.round2Rank || 99) - (b.round2Rank || 99) || (a.round2Time || 999) - (b.round2Time || 999));
      while (buckets[i].length > 5) {
        const overflow = buckets[i].pop();
        if (i + 1 >= buckets.length) buckets.push([]);
        buckets[i + 1].unshift(overflow);
      }
    }

    const rooms = [];
    let leagueNum = 0;
    buckets.forEach((members) => {
      if (members.length === 0) return;
      leagueNum += 1;
      rooms.push({
        roomId: `r3_league_${leagueNum}`,
        label: `3R ${LEAGUE_NAMES[leagueNum - 1] || leagueNum + '리그'}`,
        trackKey: 'egypt_desert',
        round: 3,
        tierRank: leagueNum,
        players: members
      });
    });
    return rooms;
  }

  const MatchMaker = {
    computeRoomSizes,
    assignRound1Random,
    assignRound2ByRank,
    computePromotionRelegation,
    assignRound3ByPromotion,
    assignRound3ByRank: assignRound3ByPromotion
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = MatchMaker;
  } else {
    global.MatchMaker = MatchMaker;
  }
})(typeof window !== 'undefined' ? window : globalThis);
