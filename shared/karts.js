// 공용 카트 7종 & 타이어 4종 밸런스 데이터 (모든 카트 능력치 총합 14점 균형)
(function (global) {
  const KART_BODIES = [
    {
      id: 'classic',
      name: '클래식 레이서',
      tag: '균형형',
      defaultColor: '#ef4444',
      stats: { speed: 4, accel: 3, handling: 4, stability: 3 }
    },
    {
      id: 'turbo',
      name: '터보 스포츠',
      tag: '직선 최강',
      defaultColor: '#facc15',
      stats: { speed: 5, accel: 4, handling: 3, stability: 2 }
    },
    {
      id: 'buggy',
      name: '오프로드 버기',
      tag: '진흙 돌파',
      defaultColor: '#22c55e',
      stats: { speed: 3, accel: 3, handling: 3, stability: 5 }
    },
    {
      id: 'sleigh',
      name: '썰매 익스프레스',
      tag: '빙판 특화',
      defaultColor: '#dc2626',
      stats: { speed: 4, accel: 3, handling: 3, stability: 4 }
    },
    {
      id: 'truck',
      name: '미니 트럭',
      tag: '충돌 방어',
      defaultColor: '#3b82f6',
      stats: { speed: 3, accel: 2, handling: 4, stability: 5 }
    },
    {
      id: 'rocket',
      name: '로켓 캡슐',
      tag: '초반 가속',
      defaultColor: '#e2e8f0',
      stats: { speed: 4, accel: 5, handling: 3, stability: 2 }
    },
    {
      id: 'retro',
      name: '레트로 오픈카',
      tag: '급코너 특화',
      defaultColor: '#a855f7',
      stats: { speed: 3, accel: 3, handling: 5, stability: 3 }
    }
  ];

  const KART_TIRES = [
    {
      id: 'slick',
      name: '슬릭 타이어',
      desc: '아스팔트 최고속도 +3%',
      speedMul: 1.03,
      iceGripBonus: 0,
      mudResist: 0,
      turnBonus: 0
    },
    {
      id: 'spike',
      name: '스파이크 타이어',
      desc: '빙판 미끄러짐 30% 감소',
      speedMul: 1.0,
      iceGripBonus: 0.30,
      mudResist: 0,
      turnBonus: 0
    },
    {
      id: 'offroad',
      name: '빅풋 오프로드',
      desc: '진흙·물웅덩이 감속 완화',
      speedMul: 0.99,
      iceGripBonus: 0.08,
      mudResist: 0.45,
      turnBonus: 0
    },
    {
      id: 'neon',
      name: '네온 튜닝',
      desc: '발광 휠 + 코너링 회전 보강',
      speedMul: 1.0,
      iceGripBonus: 0.05,
      mudResist: 0,
      turnBonus: 0.18
    }
  ];

  const PAINT_PALETTE = [
    '#ef4444', '#f97316', '#facc15', '#22c55e', '#14b8a6',
    '#38bdf8', '#3b82f6', '#8b5cf6', '#ec4899', '#f8fafc'
  ];

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { KART_BODIES, KART_TIRES, PAINT_PALETTE };
  } else {
    global.KART_BODIES = KART_BODIES;
    global.KART_TIRES = KART_TIRES;
    global.PAINT_PALETTE = PAINT_PALETTE;
  }
})(typeof window !== 'undefined' ? window : globalThis);
