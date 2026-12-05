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
      offRoadSpeedMul: 0.66,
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
      offRoadSpeedMul: 0.64,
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
    },

    egypt_desert: {
      id: 'egypt_desert',
      round: 3,
      name: '3라운드 · 고대 이집트 사막 서킷',
      subtitle: '피라미드 터널 → 오르막 슈퍼 점프대 → 모래 폭풍 → 양측 오아시스 → 스핑크스 & 신들의 석상',
      laps: 3,
      roadWidth: 23.0,
      baseFriction: 0.984,
      gripFactor: 0.92,
      offRoadSpeedMul: 0.45,
      skyColor: 0x67b8f7,
      fogColor: 0xeed4a2,
      // 1·2라운드 대비 약 +30% 확장된 대형 이집트 사막 순환 코스 (image_1adff9 윤곽 기반)
      // 좌측 출발선 -> 북쪽 피라미드 터널 -> 부드러운 오르막 언덕(y=0->8.0) -> 4개 슈퍼 점프대 -> 모래 폭풍 -> 우측 양측 오아시스 -> 하단 스핑크스 & 신들의 석상
      points: [
        [-118, 0.0,   42],  // 0: 출발/결승지점 (좌측 직선, 북향)
        [-118, 0.0,  -16],  // 1: 야자수 직선
        [-118, 0.0,  -78],  // 2: 피라미드 터널 진입
        [-112, 0.0, -134],  // 3: 피라미드 터널 출구 & 커브
        [ -72, 2.2, -162],  // 4: 오르막 언덕 시작 (완만한 경사)
        [ -32, 6.2, -165],  // 5: 오르막 언덕 중반
        [   6, 8.2, -165],  // 6: 슈퍼 점프대 4개 정상!
        [  46, 4.2, -158],  // 7: 점프 착지 및 모래 폭풍 진입
        [  82, 1.0, -126],  // 8: 모래 폭풍 & 모래 언덕 구간
        [ 108, 0.0,  -88],  // 9: 오아시스 진입 커브
        [ 148, 0.0,  -52],  // 10: 양측 오아시스 상단
        [ 154, 0.0,   12],  // 11: 양측 오아시스 하단
        [ 114, 0.0,   58],  // 12: 우하단 야자수 커브
        [  94, 0.0,  112],  // 13: 스핑크스 우측 진입
        [  52, 0.0,  154],  // 14: 스핑크스 하단 & 배두인 천막 앞
        [ -12, 0.0,  156],  // 15: 스핑크스 좌측 통과
        [ -46, 0.0,  128],  // 16: 신들의 석상 진입
        [ -98, 0.0,  128],  // 17: 신들의 석상 대로 통과
        [-118, 0.0,   96]   // 18: 사막 관중석 앞 -> 출발선 복귀
      ],
      gimmicks: [
        { type: 'boost',     t: 0.05, lateral:  0.0,  length: 8.0, width: 4.2 },
        { type: 'boost',     t: 0.19, lateral:  0.0,  length: 8.0, width: 4.5 }, // 오르막 추진 부스트
        // 슈퍼 점프대 4개 나란히 배치! (언덕 정상 t = 0.255)
        { type: 'superjump', t: 0.255, lateral: -0.68, length: 8.5, width: 4.4 },
        { type: 'superjump', t: 0.255, lateral: -0.23, length: 8.5, width: 4.4 },
        { type: 'superjump', t: 0.255, lateral:  0.23, length: 8.5, width: 4.4 },
        { type: 'superjump', t: 0.255, lateral:  0.68, length: 8.5, width: 4.4 },
        // 모래 폭풍 지역 (시야 흐림 + 조향 흔들림!)
        { type: 'sandstorm', t: 0.33, lateral:  0.0,  radius: 26.0 },
        { type: 'sandstorm', t: 0.37, lateral:  0.0,  radius: 24.0 },
        // 오아시스 구간 부스터 & 물 웅덩이
        { type: 'water',     t: 0.48, lateral: -0.25, radius: 4.2 },
        { type: 'boost',     t: 0.53, lateral:  0.2,  length: 8.0, width: 4.0 },
        { type: 'boost',     t: 0.74, lateral:  0.0,  length: 8.0, width: 4.2 },
        { type: 'boost',     t: 0.92, lateral:  0.0,  length: 8.5, width: 4.2 }
      ],
      itemRows: [0.09, 0.30, 0.51, 0.71, 0.88]
    }
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { TRACK_CONFIGS };
  } else {
    global.TRACK_CONFIGS = TRACK_CONFIGS;
  }
})(typeof window !== 'undefined' ? window : globalThis);
