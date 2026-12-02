// 공용 아이템 7종 및 순위별 등장 가중치 (하위권 역전 보정)
(function (global) {
  const ITEMS = {
    turbo: {
      id: 'turbo',
      name: '터보 부스터',
      icon: '🚀',
      color: '#14b8a6',
      desc: '2.5초간 최고속도 +35%, 진흙·물 감속 무시'
    },
    banana: {
      id: 'banana',
      name: '바나나 껍질',
      icon: '🍌',
      color: '#facc15',
      desc: '뒤에 투하! 밟은 카트 1.2초 스핀'
    },
    snowball: {
      id: 'snowball',
      name: '추적 눈덩이',
      icon: '❄️',
      color: '#38bdf8',
      desc: '앞 순위 카트 자동 추적 · 1.5초 빙결 감속'
    },
    shield: {
      id: 'shield',
      name: '무지개 보호막',
      icon: '🛡️',
      color: '#a855f7',
      desc: '5초간 모든 공격·함정 1회 방어'
    },
    lightning: {
      id: 'lightning',
      name: '번개 구름',
      icon: '⚡',
      color: '#f59e0b',
      desc: '앞선 모든 카트를 2초간 소형화·감속!'
    },
    magnet: {
      id: 'magnet',
      name: '자석 부스트',
      icon: '🧲',
      color: '#ec4899',
      desc: '앞 카트에 3초간 자력 연결해 빠르게 추격'
    },
    blizzard: {
      id: 'blizzard',
      name: '눈보라 시야 가림',
      icon: '🌨️',
      color: '#93c5fd',
      desc: '나를 제외한 모든 라이벌 화면에 3초간 눈보라!'
    }
  };

  // 순위(1~5등)별 아이템 등장 가중치
  const RANK_WEIGHTS = {
    1: { shield: 34, banana: 36, turbo: 20, blizzard: 10 },
    2: { banana: 22, snowball: 26, shield: 20, turbo: 22, blizzard: 10 },
    3: { turbo: 24, snowball: 24, magnet: 22, shield: 14, blizzard: 16 },
    4: { turbo: 22, magnet: 26, lightning: 26, snowball: 14, blizzard: 12 },
    5: { lightning: 36, magnet: 30, turbo: 22, blizzard: 12 }
  };

  function rollRandomItem(rank) {
    const clamped = Math.max(1, Math.min(5, rank || 3));
    const table = RANK_WEIGHTS[clamped];
    const entries = Object.entries(table);
    const total = entries.reduce((acc, [, w]) => acc + w, 0);
    let r = Math.random() * total;
    for (const [id, w] of entries) {
      r -= w;
      if (r <= 0) return ITEMS[id];
    }
    return ITEMS.turbo;
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { ITEMS, RANK_WEIGHTS, rollRandomItem };
  } else {
    global.ITEMS = ITEMS;
    global.RANK_WEIGHTS = RANK_WEIGHTS;
    global.rollRandomItem = rollRandomItem;
  }
})(typeof window !== 'undefined' ? window : globalThis);
