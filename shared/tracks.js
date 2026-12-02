// 공용 트랙 데이터 (클라이언트 & 서버 공용)
// 트랙 굴곡, 기믹 위치(t: 0.0 ~ 1.0, lateral: -1.0 ~ 1.0)를 여기서 손쉽게 수정할 수 있습니다.

(function (global) {
  const TRACK_CONFIGS = {
    meadow_castle: {
      id: 'meadow_castle',
      round: 1,
      name: '1라운드 · 초원 성채 서킷',
      subtitle: '들판 → 중세 성채 → 호수 목조 다리 → 진흙 헤어핀 & 시케인',
      laps: 3,
      roadWidth: 23.0,
      baseFriction: 0.985,
      gripFactor: 1.0,
      skyColor: 0x8ad4ff,
      fogColor: 0xb7e4ff,
      // 업로드한 1라운드 스케치(image_ee51ba) 윤곽을 반영한 폐곡선 제어점
      points: [
        [-56.7, 0, -64.8],   // 0: 출발선 (좌상단 초원)
        [-5.4, 0, -78.3],   // 1: 상단 완만한 커브
        [59.4, 0, -64.8],   // 2: 성문 진입 직전
        [102.6, 0, -18.9],   // 3: 성채 내부 큰 커브 상단
        [105.3, 0, 35.1],   // 4: 성채 안뜰 & 출구
        [70.2, 0, 75.6],   // 5: 성 밖 호수 다리 진입
        [18.9, 0, 83.7],   // 6: 호수 목조 다리 중앙
        [-21.6, 0, 67.5],   // 7: 호수 다리 끝 S커브
        [-62.1, 0, 97.2],   // 8: 좌하단 헤어핀 진입 (진흙탕)
        [-108.0, 0, 83.7],   // 9: 좌하단 헤어핀 정점
        [-97.2, 0, 43.2],   // 10: 헤어핀 탈출 (점프대)
        [-51.3, 0, 21.6],   // 11: 좌측 안쪽 시케인 안쪽 정점
        [-54.0, 0, -10.8],   // 12: 시케인 전환
        [-91.8, 0, -32.4],   // 13: 좌측 바깥 커브
        [-83.7, 0, -56.7]    // 14: 출발선 복귀
      ],
      zones: {
        castleRange: [0.16, 0.36],
        bridgeRange: [0.39, 0.52]
      },
      gimmicks: [
        { type: 'boost', t: 0.08, lateral: 0.0, length: 7, width: 3.4 },
        { type: 'jump',  t: 0.27, lateral: -0.25, length: 6.5, width: 4.0 },
        { type: 'water', t: 0.44, lateral: 0.25, radius: 3.8 },
        { type: 'boost', t: 0.49, lateral: -0.2, length: 7, width: 3.4 },
        { type: 'mud',   t: 0.59, lateral: 0.1, radius: 4.8 },
        { type: 'water', t: 0.65, lateral: -0.22, radius: 4.0 },
        { type: 'mud',   t: 0.70, lateral: 0.15, radius: 4.4 },
        { type: 'jump',  t: 0.74, lateral: 0.0, length: 6.5, width: 4.4 },
        { type: 'mud',   t: 0.82, lateral: -0.15, radius: 4.0 },
        { type: 'boost', t: 0.94, lateral: 0.0, length: 7.5, width: 3.6 }
      ],
      itemRows: [0.11, 0.34, 0.56, 0.80]
    },

    arctic_aurora: {
      id: 'arctic_aurora',
      round: 2,
      name: '2라운드 · 북극 오로라 익스프레스',
      subtitle: '긴 직선 얼음 언덕 → 오로라 트리 광장 → 빙판 S커브 & 얼음 구덩이',
      laps: 3,
      roadWidth: 23.0,
      baseFriction: 0.991,
      gripFactor: 0.58,
      skyColor: 0x071326,
      fogColor: 0x0b1d38,
      // 업로드한 2라운드 스케치(image_fb00c0) 윤곽을 반영한 폐곡선 제어점
      points: [
        [-70.2, 0, 83.7],  // 0: 좌측 긴 직선 하단 (출발선)
        [-70.2, 0, 29.7],  // 1: 좌측 직선 가속 구간
        [-70.2, 3.5, -18.9],  // 2: 좌측 직선 얼음 언덕 정점!
        [-70.2, 0, -70.2],  // 3: 좌측 직선 상단 착지
        [-62.1, 0, -110.7],  // 4: 좌상단 둥근 봉우리
        [-29.7, 0, -108.0],  // 5: 상단 꺾임 진입
        [-10.8, 0, -78.3],  // 6: 상단 안쪽 함몰 커브
        [32.4, 0, -81.0],  // 7: 우상단 돌출 커브 진입
        [72.9, 0, -64.8],  // 8: 우상단 돌출 정점
        [67.5, 0, -29.7],  // 9: 우상단 탈출
        [27.0, 0, -16.2],  // 10: 우측 중앙 안쪽 직선 진입
        [24.3, 0, 16.2],  // 11: 우측 중앙 안쪽 직선
        [29.7, 0, 43.2],  // 12: 우하단 돌출 진입
        [70.2, 0, 56.7],  // 13: 우하단 돌출 상단
        [78.3, 2.5, 86.4],  // 14: 우하단 얼음 언덕 커브!
        [48.6, 0, 110.7],  // 15: 하단 직선 진입
        [-8.1, 0, 110.7],  // 16: 하단 수평 직선
        [-56.7, 0, 110.7]   // 17: 좌하단 직각 코너
      ],
      gimmicks: [
        { type: 'boost', t: 0.05, lateral: 0.0, length: 7.5, width: 4.0 },
        { type: 'jump',  t: 0.13, lateral: 0.0, length: 6.5, width: 4.5 },
        { type: 'boost', t: 0.36, lateral: -0.2, length: 7.0, width: 3.6 },
        { type: 'pit',   t: 0.46, lateral: 0.36, radius: 3.1 },
        { type: 'boost', t: 0.57, lateral: 0.0, length: 7.0, width: 3.6 },
        { type: 'pit',   t: 0.67, lateral: -0.34, radius: 3.1 },
        { type: 'jump',  t: 0.77, lateral: 0.15, length: 6.5, width: 4.0 },
        { type: 'pit',   t: 0.87, lateral: 0.35, radius: 3.0 },
        { type: 'boost', t: 0.93, lateral: 0.0, length: 7.5, width: 3.8 }
      ],
      itemRows: [0.09, 0.31, 0.54, 0.82]
    }
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { TRACK_CONFIGS };
  } else {
    global.TRACK_CONFIGS = TRACK_CONFIGS;
  }
})(typeof window !== 'undefined' ? window : globalThis);
