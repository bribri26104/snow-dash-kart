// 3라운드 맵: 고대 이집트 사막 서킷 (노을 하늘 그라데이션 · 다층 모래폭풍 · 굴곡 오아시스 & 물 추락 구조 · 풍성한 야자수 충돌 · 낙타 '낙타~!' · 미라 도로 외 배치 · 대형 스핑크스 · 오르막/내리막 가드레일)
(function (global) {
  function buildSunsetSkyDome() {
    const mat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      vertexShader: `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        varying vec3 vWorldPos;
        void main() {
          vec3 dir = normalize(vWorldPos);
          float h = clamp(dir.y, 0.0, 1.0);

          // 지평선(h=0)의 따뜻한 노을빛에서 상단 맑은 하늘색으로 자연스럽게 물드는 그라데이션
          vec3 sunsetHorizon = vec3(0.99, 0.48, 0.22);
          vec3 sunsetPeach   = vec3(0.99, 0.74, 0.48);
          vec3 skyMid        = vec3(0.32, 0.67, 0.94);
          vec3 skyZenith     = vec3(0.14, 0.41, 0.80);

          vec3 col = mix(sunsetHorizon, sunsetPeach, smoothstep(0.0, 0.13, h));
          col = mix(col, skyMid, smoothstep(0.10, 0.34, h));
          col = mix(col, skyZenith, smoothstep(0.42, 0.92, h));

          // 대기 산란이 반영된 사실적인 석양 태양 연출 (하드 컷아웃 없이 빛무리·코로나 자연 융합)
          vec3 sunDir = normalize(vec3(-0.30, 0.145, -0.942));
          float sunDot = max(dot(dir, sunDir), 0.0);
          float wideGlow = pow(sunDot, 4.0) * smoothstep(0.48, 0.0, h);
          float mieHalo  = pow(sunDot, 26.0);
          float corona   = pow(sunDot, 160.0);
          float sunDisc  = smoothstep(0.9983, 0.99935, sunDot);

          col += vec3(0.95, 0.38, 0.12) * wideGlow * 0.42;
          col += vec3(1.00, 0.68, 0.30) * mieHalo * 0.55;
          col += vec3(1.00, 0.88, 0.62) * corona * 0.85;
          col = mix(col, vec3(1.00, 0.98, 0.88), sunDisc);

          // 얇게 물든 저녁 구름 띠 (은은한 노을빛 반사)
          float cloudBand = smoothstep(0.05, 0.18, h) * smoothstep(0.42, 0.16, h);
          float wave = sin(dir.x * 9.0 + dir.z * 5.0) * cos(dir.z * 7.5 - dir.x * 4.0);
          float wisp = smoothstep(0.28, 0.85, wave) * cloudBand * 0.16;
          vec3 cloudTint = mix(vec3(1.0, 0.78, 0.56), vec3(1.0, 0.92, 0.82), pow(sunDot, 3.0));
          col = mix(col, cloudTint, wisp);

          gl_FragColor = vec4(col, 1.0);
        }
      `
    });
    const dome = new THREE.Mesh(new THREE.SphereGeometry(1050, 36, 24), mat);
    return dome;
  }

  function buildFeluccaBoat(scale = 1.0) {
    const g = new THREE.Group();
    const hullMat = new THREE.MeshStandardMaterial({ color: 0x7c4a21, roughness: 0.85, flatShading: true });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.75 });
    const sailMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.7, side: THREE.DoubleSide });

    const hull = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 0.72, 5.4, 8), hullMat);
    hull.rotation.x = Math.PI / 2;
    hull.scale.set(1.0, 1.0, 0.52);
    hull.position.y = 0.35;
    hull.castShadow = true;
    g.add(hull);

    const deck = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.14, 3.8), trimMat);
    deck.position.set(0, 0.62, 0);
    g.add(deck);

    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 5.2, 6), hullMat);
    mast.position.set(0, 3.1, 0.2);
    g.add(mast);

    const yard = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 5.6, 6), hullMat);
    yard.position.set(0, 4.3, 0.15);
    yard.rotation.x = 0.65;
    g.add(yard);

    const sailShape = new THREE.Shape();
    sailShape.moveTo(0, 0);
    sailShape.lineTo(0, 4.4);
    sailShape.lineTo(3.4, 0.9);
    sailShape.closePath();
    const sailGeo = new THREE.ShapeGeometry(sailShape);
    const sail = new THREE.Mesh(sailGeo, sailMat);
    sail.position.set(0.06, 1.2, -1.4);
    sail.rotation.y = Math.PI / 2;
    sail.castShadow = true;
    g.add(sail);

    g.scale.setScalar(scale);
    return g;
  }

  function buildEgyptianMudHouse(w, h, d, roofAccentHex) {
    const g = new THREE.Group();
    const brickTex = ProceduralTextures.sandstoneBrick();
    const wallMat = new THREE.MeshStandardMaterial({ map: brickTex, color: 0xe2c191, roughness: 0.9 });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0xb88b58, roughness: 0.92 });
    const winMat  = new THREE.MeshStandardMaterial({ color: 0x2a1a0e, roughness: 0.95 });
    const glowWin = new THREE.MeshStandardMaterial({ color: 0xfde68a, emissive: 0xd97706, emissiveIntensity: 0.35 });
    const rugMat  = new THREE.MeshStandardMaterial({ color: roofAccentHex, roughness: 0.78 });
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x6b3e26, roughness: 0.86 });

    // 석재 기단 + 흙벽돌 본체
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(w + 0.6, 0.75, d + 0.6), trimMat);
    plinth.position.y = 0.38;
    g.add(plinth);

    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
    body.position.y = h * 0.5 + 0.3;
    body.castShadow = true;
    body.receiveShadow = true;
    g.add(body);

    // 옥상 난간(요철 파라펫) + 지붕 카펫 + 작은 옥상 창고
    const topY = h + 0.3;
    const parapetH = 0.72;
    [
      [w + 0.2, parapetH, 0.42, 0, topY + parapetH * 0.5, d * 0.5 - 0.16],
      [w + 0.2, parapetH, 0.42, 0, topY + parapetH * 0.5, -d * 0.5 + 0.16],
      [0.42, parapetH, d + 0.2, w * 0.5 - 0.16, topY + parapetH * 0.5, 0],
      [0.42, parapetH, d + 0.2, -w * 0.5 + 0.16, topY + parapetH * 0.5, 0]
    ].forEach(([bw, bh, bd, bx, by, bz]) => {
      const p = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), trimMat);
      p.position.set(bx, by, bz);
      g.add(p);
    });

    const rug = new THREE.Mesh(new THREE.BoxGeometry(w * 0.54, 0.1, d * 0.54), rugMat);
    rug.position.set(0, topY + 0.06, 0);
    g.add(rug);

    // 사면(특히 카트가 다리에서 정면으로 바라보는 -X 서쪽 벽면!)에 아치 창문·문·나무 들보·천막 차양 배치
    const addFacadeDetails = (faceRotY, faceSpan, faceDepth, isMainOasisFace) => {
      const fg = new THREE.Group();
      fg.rotation.y = faceRotY;
      const zOff = faceDepth * 0.5 + 0.06;

      // 상층부 창문 2~3개 (나무 창틀 + 은은한 실내 불빛)
      const cols = isMainOasisFace ? [-0.3, 0, 0.3] : [-0.26, 0.26];
      cols.forEach((cFrac, idx) => {
        const wx = cFrac * faceSpan;
        const wy = h * 0.68 + 0.2;
        const frame = new THREE.Mesh(new THREE.BoxGeometry(1.45, 1.55, 0.18), woodMat);
        frame.position.set(wx, wy, zOff);
        fg.add(frame);
        const glass = new THREE.Mesh(new THREE.BoxGeometry(1.05, 1.15, 0.22), (idx % 2 === 0 ? glowWin : winMat));
        glass.position.set(wx, wy, zOff + 0.03);
        fg.add(glass);
        // 돌출 나무 지붕 들보
        const beam = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.26, 1.1), woodMat);
        beam.position.set(wx, topY - 0.35, zOff + 0.42);
        fg.add(beam);
      });

      // 하층부 출입문 & 컬러 차양 천막 (오아시스 방향 정면)
      if (isMainOasisFace) {
        const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(2.1, 3.1, 0.22), trimMat);
        doorFrame.position.set(0, 1.9, zOff);
        fg.add(doorFrame);
        const door = new THREE.Mesh(new THREE.BoxGeometry(1.55, 2.75, 0.26), winMat);
        door.position.set(0, 1.72, zOff + 0.04);
        fg.add(door);
        const awning = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.14, 1.85), rugMat);
        awning.position.set(0, 3.65, zOff + 0.85);
        awning.rotation.x = 0.28;
        fg.add(awning);
        [-1.85, 1.85].forEach((px) => {
          const post = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 3.2, 6), woodMat);
          post.position.set(px, 1.85, zOff + 1.55);
          fg.add(post);
        });
      }
      g.add(fg);
    };

    // -X (오아시스 돌다리에서 카트가 바라보는 방향!), +Z, -Z, +X 모두 디테일 적용
    addFacadeDetails(-Math.PI / 2, d, w, true);
    addFacadeDetails(0, w, d, true);
    addFacadeDetails(Math.PI, w, d, false);
    addFacadeDetails(Math.PI / 2, d, w, false);

    return g;
  }

  function buildTempleTreasureHoard(goldMat) {
    const g = new THREE.Group();
    const sparkles = [];
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x5c2e14, roughness: 0.82 });
    const coinMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xca8a04,
      emissiveIntensity: 0.38,
      metalness: 0.85,
      roughness: 0.18,
      flatShading: true
    });
    const gemColors = [0xef4444, 0x10b981, 0x3b82f6, 0xa855f7];

    // 황금 동전 더미 6개
    [
      [-10, -4, 4.2, 2.3], [0, -2, 5.2, 2.9], [11, -3, 4.0, 2.2],
      [-5, 4, 3.6, 1.9], [6, 4.5, 3.8, 2.0], [-14, 2.5, 3.1, 1.6]
    ].forEach(([mx, mz, rad, mh]) => {
      const mound = new THREE.Mesh(
        new THREE.ConeGeometry(rad, mh, 10),
        coinMat
      );
      mound.position.set(mx, mh * 0.42, mz);
      mound.castShadow = true;
      g.add(mound);
    });

    // 열려 있는 황금 보물상자 3개
    [[-7, 1.2, 0.35], [2.5, 2.8, -0.2], [11.5, 1.8, -0.55]].forEach(([cx, cz, ry]) => {
      const cg = new THREE.Group();
      cg.position.set(cx, 0, cz);
      cg.rotation.y = ry;
      const box = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.8, 2.1), woodMat);
      box.position.y = 0.9;
      box.castShadow = true;
      cg.add(box);
      const band = new THREE.Mesh(new THREE.BoxGeometry(3.32, 0.28, 2.22), goldMat);
      band.position.y = 1.45;
      cg.add(band);
      const lid = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.65, 2.1), woodMat);
      lid.position.set(0, 2.2, -1.15);
      lid.rotation.x = -0.85;
      cg.add(lid);
      const coins = new THREE.Mesh(new THREE.SphereGeometry(1.25, 9, 7), coinMat);
      coins.scale.set(1.15, 0.55, 0.72);
      coins.position.set(0, 1.85, 0);
      cg.add(coins);
      g.add(cg);
    });

    // 금괴(골드바) 탑 & 황금 항아리
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 3 - row; col++) {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.55, 0.85), goldMat);
        bar.position.set(-1.5 + col * 1.65 + row * 0.82, 0.28 + row * 0.55, -7.2);
        g.add(bar);
      }
    }
    [[-12, -1], [8.5, -5.8], [14, -0.5], [-4.5, -6.5]].forEach(([vx, vz]) => {
      const vase = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.75, 2.1, 9), goldMat);
      vase.position.set(vx, 1.05, vz);
      g.add(vase);
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.45, 0.65, 8), goldMat);
      neck.position.set(vx, 2.35, vz);
      g.add(neck);
    });

    // 반짝이는 보석들 (루비·에메랄드·사파이어·자수정)
    for (let i = 0; i < 16; i++) {
      const gc = gemColors[i % gemColors.length];
      const gemMat = new THREE.MeshStandardMaterial({
        color: gc,
        emissive: gc,
        emissiveIntensity: 0.6,
        metalness: 0.4,
        roughness: 0.1
      });
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.58 + (i % 3) * 0.18, 0), gemMat);
      const ang = (i / 16) * Math.PI * 2;
      const rr = 3.5 + (i % 4) * 2.8;
      const gx = Math.cos(ang) * rr;
      const gz = Math.sin(ang) * rr * 0.55;
      const baseY = 1.4 + (i % 3) * 0.55;
      gem.position.set(gx, baseY, gz);
      g.add(gem);
      sparkles.push({ mesh: gem, baseY, phase: i * 0.7 });
    }

    return { group: g, sparkles };
  }

  function buildMagicLampGenie(goldMat) {
    const g = new THREE.Group();
    const rockMat = new THREE.MeshStandardMaterial({ color: 0xb08452, roughness: 0.92, flatShading: true });
    const lampMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xb45309,
      emissiveIntensity: 0.32,
      metalness: 0.82,
      roughness: 0.22
    });
    const genieBlue = new THREE.MeshStandardMaterial({ color: 0x38a3ff, roughness: 0.45, emissive: 0x0284c7, emissiveIntensity: 0.18 });
    const genieTailMat = new THREE.MeshStandardMaterial({
      color: 0x2589e8,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.3,
      transparent: true,
      opacity: 0.88,
      roughness: 0.35
    });
    const sashMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.65 });
    const hairMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.7 });
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 });

    // 사암 바위 받침 + 황금 요술 램프
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(2.6, 0), rockMat);
    rock.scale.set(1.4, 0.55, 1.2);
    rock.position.set(0, 0.7, 0);
    g.add(rock);

    const lampGroup = new THREE.Group();
    lampGroup.position.set(0, 1.75, 0);
    const lampFoot = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.85, 0.45, 10), lampMat);
    lampGroup.add(lampFoot);
    const lampBody = new THREE.Mesh(new THREE.SphereGeometry(1.15, 12, 10), lampMat);
    lampBody.scale.set(1.45, 0.62, 0.92);
    lampBody.position.set(0, 0.68, 0);
    lampGroup.add(lampBody);
    const lampSpout = new THREE.Mesh(new THREE.ConeGeometry(0.38, 1.7, 8), lampMat);
    lampSpout.rotation.z = -1.12;
    lampSpout.position.set(1.65, 1.12, 0);
    lampGroup.add(lampSpout);
    const lampHandle = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.12, 8, 14), lampMat);
    lampHandle.position.set(-1.55, 0.85, 0);
    lampGroup.add(lampHandle);
    const lampKnob = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 8), lampMat);
    lampKnob.position.set(0, 1.48, 0);
    lampGroup.add(lampKnob);
    g.add(lampGroup);

    // 램프 주둥이에서 피어오르는 지니 본체 (호버링 애니메이션 그룹)
    const genieBody = new THREE.Group();
    genieBody.position.set(0.4, 2.9, 0);

    // S자 곡선 마법 연기 꼬리
    const tailCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(1.85, 0.0, 0),
      new THREE.Vector3(0.4, 1.0, 0.25),
      new THREE.Vector3(-1.35, 2.0, -0.1),
      new THREE.Vector3(-0.35, 3.6, 0),
      new THREE.Vector3(0, 4.9, 0)
    ]);
    const tailMesh = new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 24, 0.68, 10, false), genieTailMat);
    genieBody.add(tailMesh);

    // 빨간 허리띠(사쉬)
    const sash = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 0.88, 0.95, 12), sashMat);
    sash.position.set(0, 4.85, 0);
    genieBody.add(sash);

    // 근육질 역삼각형 파란 상체
    const lowerTorso = new THREE.Mesh(new THREE.CylinderGeometry(1.85, 1.08, 2.1, 12), genieBlue);
    lowerTorso.position.set(0, 6.25, 0);
    lowerTorso.castShadow = true;
    genieBody.add(lowerTorso);
    const chest = new THREE.Mesh(new THREE.SphereGeometry(2.15, 14, 12), genieBlue);
    chest.scale.set(1.22, 0.92, 0.88);
    chest.position.set(0, 7.65, 0);
    chest.castShadow = true;
    genieBody.add(chest);

    // 팔짱 낀 튼튼한 양팔 + 황금 손목 팔찌
    [-1, 1].forEach((side) => {
      const shoulder = new THREE.Mesh(new THREE.SphereGeometry(1.05, 10, 10), genieBlue);
      shoulder.position.set(side * 2.35, 8.05, 0.15);
      genieBody.add(shoulder);
      const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.62, 2.55, 10), genieBlue);
      forearm.rotation.z = side * 1.25;
      forearm.rotation.y = side * -0.32;
      forearm.position.set(side * 1.12, 7.35, 1.48);
      genieBody.add(forearm);
      const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.68, 0.52, 10), goldMat);
      cuff.rotation.z = side * 1.25;
      cuff.position.set(side * 0.25, 7.08, 1.72);
      genieBody.add(cuff);
    });

    // 지니 얼굴 (뾰족한 귀, 황금 귀걸이, 환한 미소, 꼬부라진 턱수염, 상투 머리!)
    const head = new THREE.Mesh(new THREE.SphereGeometry(1.28, 14, 12), genieBlue);
    head.scale.set(0.95, 1.15, 0.95);
    head.position.set(0, 9.95, 0.1);
    head.castShadow = true;
    genieBody.add(head);

    [-0.36, 0.36].forEach((ex) => {
      const eyeW = new THREE.Mesh(new THREE.SphereGeometry(0.26, 8, 8), whiteMat);
      eyeW.scale.set(0.85, 1.2, 0.6);
      eyeW.position.set(ex, 10.22, 1.14);
      genieBody.add(eyeW);
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.11, 6, 6), hairMat);
      pupil.position.set(ex, 10.22, 1.28);
      genieBody.add(pupil);
    });
    const smile = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.13, 6, 12, Math.PI), whiteMat);
    smile.rotation.z = Math.PI;
    smile.position.set(0, 9.62, 1.16);
    genieBody.add(smile);

    // 검은 턱수염 & 황금 귀걸이 & 상투 포니테일
    const beard = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.85, 8), hairMat);
    beard.rotation.x = Math.PI;
    beard.position.set(0, 8.75, 0.95);
    genieBody.add(beard);
    [-1, 1].forEach((side) => {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.72, 6), genieBlue);
      ear.rotation.z = side * -1.1;
      ear.position.set(side * 1.25, 10.05, 0.05);
      genieBody.add(ear);
    });
    const earring = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.07, 6, 12), goldMat);
    earring.position.set(-1.32, 9.55, 0.08);
    genieBody.add(earring);

    const hairTie = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.09, 6, 10), goldMat);
    hairTie.rotation.x = Math.PI / 2;
    hairTie.position.set(0, 11.42, -0.1);
    genieBody.add(hairTie);
    const topknot = new THREE.Mesh(new THREE.ConeGeometry(0.38, 1.45, 8), hairMat);
    topknot.rotation.z = -0.35;
    topknot.position.set(0.22, 12.15, -0.15);
    genieBody.add(topknot);

    // 주위를 맴도는 황금 마법 반짝이 별들
    const magicStars = [];
    for (let i = 0; i < 8; i++) {
      const star = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.36, 0),
        new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfacc15, emissiveIntensity: 0.85 })
      );
      genieBody.add(star);
      magicStars.push({ mesh: star, angle: (i / 8) * Math.PI * 2, y: 3.5 + (i % 4) * 2.2, r: 3.1 + (i % 2) * 0.9 });
    }

    const shoutSprite = makeShoutSprite('모래폭풍 맛이 어때?', '#0284c7', '#0c4a6e', 300, 6.2, 16.5);
    g.add(shoutSprite);
    g.add(genieBody);
    return { group: g, genieBody, magicStars, shoutSprite };
  }

  function buildPrincessJasmine(goldMat) {
    const g = new THREE.Group();
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xd99b66, roughness: 0.65 });
    const tealMat = new THREE.MeshStandardMaterial({ color: 0x5eead4, roughness: 0.45, emissive: 0x0d9488, emissiveIntensity: 0.14 });
    const tealLight = new THREE.MeshStandardMaterial({ color: 0x99f6e4, roughness: 0.45 });
    const hairMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.65 });
    const lipMat  = new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.4 });
    const pedestalMat = new THREE.MeshStandardMaterial({ color: 0xd9b37c, roughness: 0.88 });

    // 사암 받침대
    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 2.0, 0.55, 10), pedestalMat);
    base.position.y = 0.28;
    g.add(base);

    const bodyGroup = new THREE.Group();
    bodyGroup.position.y = 0.55;

    // 뾰족 구두 + 풍성한 하렘 팬츠(하늘색/민트색)
    [-0.42, 0.42].forEach((lx) => {
      const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.24, 0.85), tealMat);
      shoe.position.set(lx, 0.12, 0.18);
      bodyGroup.add(shoe);
      const leg = new THREE.Mesh(new THREE.SphereGeometry(0.62, 10, 10), tealMat);
      leg.scale.set(0.75, 2.15, 0.82);
      leg.position.set(lx, 1.55, 0);
      leg.castShadow = true;
      bodyGroup.add(leg);
    });
    const waistBand = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.78, 0.35, 10), tealLight);
    waistBand.position.y = 2.85;
    bodyGroup.add(waistBand);

    // 잘록한 허리 & 오프숄더 크롭탑
    const midriff = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.58, 0.85, 10), skinMat);
    midriff.position.y = 3.4;
    bodyGroup.add(midriff);
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.58, 0.85, 10), tealMat);
    top.position.y = 4.18;
    top.castShadow = true;
    bodyGroup.add(top);

    // 황금 목걸이 & 양팔
    const necklace = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.08, 6, 12), goldMat);
    necklace.rotation.x = Math.PI / 2;
    necklace.position.y = 4.72;
    bodyGroup.add(necklace);

    [-1, 1].forEach((side) => {
      const sleeve = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 8), tealLight);
      sleeve.position.set(side * 0.92, 4.32, 0);
      bodyGroup.add(sleeve);
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.15, 1.65, 8), skinMat);
      arm.position.set(side * 1.18, 3.72, side === 1 ? 0.35 : 0.15);
      arm.rotation.z = side * -0.45;
      if (side === 1) arm.rotation.x = -0.5;
      bodyGroup.add(arm);
    });

    // 얼굴 + 황금 귀걸이 + 보석 티아라 + 풍성한 검은 긴 포니테일
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.74, 12, 10), skinMat);
    head.position.y = 5.45;
    head.castShadow = true;
    bodyGroup.add(head);

    const smile = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.1, 0.1), lipMat);
    smile.position.set(0, 5.2, 0.7);
    bodyGroup.add(smile);

    [-0.78, 0.78].forEach((ex) => {
      const earring = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.06, 6, 12), goldMat);
      earring.position.set(ex, 5.22, 0.05);
      bodyGroup.add(earring);
    });

    const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.82, 12, 10), hairMat);
    hairCap.scale.set(1.05, 0.95, 1.05);
    hairCap.position.set(0, 5.62, -0.14);
    bodyGroup.add(hairCap);

    // 뒤로 풍성하게 묶인 2단 검은 포니테일 + 민트 머리끈
    const pony1 = new THREE.Mesh(new THREE.SphereGeometry(0.58, 10, 8), hairMat);
    pony1.position.set(0.25, 4.65, -0.78);
    bodyGroup.add(pony1);
    const tie1 = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.09, 6, 10), tealLight);
    tie1.rotation.x = Math.PI / 2;
    tie1.position.set(0.25, 4.2, -0.82);
    bodyGroup.add(tie1);
    const pony2 = new THREE.Mesh(new THREE.SphereGeometry(0.74, 10, 8), hairMat);
    pony2.scale.set(0.95, 1.35, 0.95);
    pony2.position.set(0.45, 3.35, -0.92);
    bodyGroup.add(pony2);

    // 황금 티아라 + 사파이어 보석
    const tiara = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.08, 6, 12, Math.PI), goldMat);
    tiara.position.set(0, 6.08, 0.35);
    tiara.rotation.x = -0.35;
    bodyGroup.add(tiara);
    const jewel = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.18, 0),
      new THREE.MeshStandardMaterial({ color: 0x2563eb, emissive: 0x3b82f6, emissiveIntensity: 0.7 })
    );
    jewel.position.set(0, 6.26, 0.52);
    bodyGroup.add(jewel);

    g.add(bodyGroup);
    const shoutSprite = makeShoutSprite('조심하세요!', '#0d9488', '#134e4a', 230, 5.0, 9.2);
    g.add(shoutSprite);
    return { group: g, bodyGroup, shoutSprite };
  }

  function buildAladdinMagicCarpet(goldMat) {
    const g = new THREE.Group();
    const purpleMat = new THREE.MeshStandardMaterial({ color: 0x4c1d95, roughness: 0.65, emissive: 0x3b0764, emissiveIntensity: 0.2 });
    const blueMat   = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.6 });
    const creamMat  = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.65 });
    const skinMat   = new THREE.MeshStandardMaterial({ color: 0xd99b66, roughness: 0.7 });
    const featherMat = new THREE.MeshStandardMaterial({ color: 0x7e22ce, roughness: 0.6 });

    // 화려한 보라·파랑·황금 마법 융단
    const carpetBase = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.22, 9.2), goldMat);
    g.add(carpetBase);
    const carpetPurple = new THREE.Mesh(new THREE.BoxGeometry(4.9, 0.26, 8.4), purpleMat);
    g.add(carpetPurple);
    const carpetCenter = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.29, 6.2), blueMat);
    g.add(carpetCenter);
    const emblem = new THREE.Mesh(new THREE.OctahedronGeometry(0.85, 0), goldMat);
    emblem.scale.set(1.2, 0.18, 1.8);
    emblem.position.y = 0.22;
    g.add(emblem);

    // 4개 모서리 황금 술(태슬)
    const tassels = [];
    [[-2.85, -4.65], [2.85, -4.65], [-2.85, 4.65], [2.85, 4.65]].forEach(([tx, tz]) => {
      const t = new THREE.Mesh(new THREE.ConeGeometry(0.38, 1.25, 6), goldMat);
      t.rotation.x = Math.PI * 0.65;
      t.position.set(tx, -0.1, tz);
      g.add(t);
      tassels.push(t);
    });

    // 알라딘 (프린스 알리 흰색·황금 의상 + 깃털 터번!)
    const aladdin = new THREE.Group();
    aladdin.position.set(0, 0.2, 0.4);
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.95, 2.2, 10), creamMat);
    torso.position.y = 1.2;
    aladdin.add(torso);
    const goldSash = new THREE.Mesh(new THREE.CylinderGeometry(0.88, 0.92, 0.45, 10), goldMat);
    goldSash.position.y = 0.65;
    aladdin.add(goldSash);
    const cape = new THREE.Mesh(new THREE.BoxGeometry(1.75, 1.9, 0.25), creamMat);
    cape.position.set(0, 1.35, -0.95);
    cape.rotation.x = 0.45;
    aladdin.add(cape);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.76, 10, 10), skinMat);
    head.position.y = 2.85;
    aladdin.add(head);
    const turban = new THREE.Mesh(new THREE.SphereGeometry(0.98, 10, 8), creamMat);
    turban.scale.set(1.15, 0.78, 1.15);
    turban.position.y = 3.45;
    aladdin.add(turban);
    const ruby = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.24, 0),
      new THREE.MeshStandardMaterial({ color: 0xe11d48, emissive: 0xbe123c, emissiveIntensity: 0.7 })
    );
    ruby.position.set(0, 3.55, 0.98);
    aladdin.add(ruby);
    const feather = new THREE.Mesh(new THREE.ConeGeometry(0.28, 1.65, 6), featherMat);
    feather.position.set(0.35, 4.35, 0.25);
    feather.rotation.z = -0.55;
    aladdin.add(feather);
    g.add(aladdin);

    g.scale.setScalar(1.55);
    return { group: g, tassels };
  }

  function buildDesertElephant(scale = 1.0) {
    const g = new THREE.Group();
    const skinMat  = new THREE.MeshStandardMaterial({ color: 0x8d939c, roughness: 0.86, flatShading: true });
    const skinDark = new THREE.MeshStandardMaterial({ color: 0x6f757e, roughness: 0.9, flatShading: true });
    const earInner = new THREE.MeshStandardMaterial({ color: 0xb8968a, roughness: 0.85 });
    const ivoryMat = new THREE.MeshStandardMaterial({ color: 0xfefce8, roughness: 0.28, metalness: 0.08 });
    const rugMat   = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.65 });
    const rugBlue  = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.65 });
    const goldTrim = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.65, roughness: 0.3 });
    const eyeWhite = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 });
    const eyeDark  = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.2 });

    // 탄탄한 몸통 + 둥근 등선 + 엉덩이 볼륨
    const body = new THREE.Mesh(new THREE.SphereGeometry(2.35, 16, 12), skinMat);
    body.scale.set(0.96, 0.94, 1.38);
    body.position.set(0, 3.42, 0);
    body.castShadow = true;
    g.add(body);

    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(1.75, 12, 10), skinMat);
    shoulder.scale.set(1.05, 1.0, 0.92);
    shoulder.position.set(0, 3.85, 1.45);
    g.add(shoulder);

    // 왕실 의장용 융단 안장(하우다 담요) + 황금 테두리 + 금색 술 장식
    const rugTop = new THREE.Mesh(new THREE.BoxGeometry(4.58, 0.52, 3.35), rugMat);
    rugTop.position.set(0, 5.15, -0.08);
    g.add(rugTop);
    const rugPanel = new THREE.Mesh(new THREE.BoxGeometry(4.64, 1.55, 3.15), rugMat);
    rugPanel.position.set(0, 4.25, -0.08);
    g.add(rugPanel);
    const rugCenter = new THREE.Mesh(new THREE.BoxGeometry(4.7, 0.85, 1.85), rugBlue);
    rugCenter.position.set(0, 4.28, -0.08);
    g.add(rugCenter);
    const trim = new THREE.Mesh(new THREE.BoxGeometry(4.74, 0.22, 3.24), goldTrim);
    trim.position.set(0, 3.45, -0.08);
    g.add(trim);
    const saddleSeat = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.55, 2.2), goldTrim);
    saddleSeat.position.set(0, 5.55, -0.08);
    g.add(saddleSeat);
    [-1.2, 0, 1.2].forEach((tz) => {
      [-2.38, 2.38].forEach((tx) => {
        const tassel = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.55, 6), goldTrim);
        tassel.position.set(tx, 3.12, tz - 0.08);
        g.add(tassel);
      });
    });

    // 입체적인 머리 + 이마 돔 + 왕실 이마 황금 장식 + 또렷한 눈
    const head = new THREE.Mesh(new THREE.SphereGeometry(1.58, 14, 12), skinMat);
    head.scale.set(0.96, 1.08, 1.02);
    head.position.set(0, 4.42, 2.95);
    head.castShadow = true;
    g.add(head);
    const crownDome = new THREE.Mesh(new THREE.SphereGeometry(1.02, 12, 10), skinMat);
    crownDome.position.set(0, 5.38, 2.75);
    g.add(crownDome);
    const headpiece = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), goldTrim);
    headpiece.scale.set(1.1, 1.4, 0.45);
    headpiece.position.set(0, 5.15, 4.22);
    g.add(headpiece);

    const ears = [];
    [-1, 1].forEach((side) => {
      // 눈(흰자 + 검은 눈동자)
      const ew = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 8), eyeWhite);
      ew.position.set(side * 1.15, 4.62, 3.85);
      g.add(ew);
      const ep = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), eyeDark);
      ep.position.set(side * 1.24, 4.62, 4.02);
      g.add(ep);

      // 자연스럽게 둥글고 부채꼴로 펼쳐진 코끼리 귀 (바깥 회색 + 안쪽 따뜻한 분홍빛!)
      const earGroup = new THREE.Group();
      earGroup.position.set(side * 1.38, 4.45, 2.45);
      const earOuter = new THREE.Mesh(new THREE.CylinderGeometry(1.38, 1.05, 0.22, 12), skinDark);
      earOuter.rotation.x = Math.PI / 2;
      earOuter.scale.set(1.05, 1.0, 1.38);
      earOuter.position.set(side * 0.95, -0.15, 0);
      earGroup.add(earOuter);
      const earIn = new THREE.Mesh(new THREE.CylinderGeometry(1.02, 0.78, 0.25, 10), earInner);
      earIn.rotation.x = Math.PI / 2;
      earIn.scale.set(0.95, 1.0, 1.25);
      earIn.position.set(side * 0.92, -0.15, 0.04);
      earGroup.add(earIn);
      earGroup.rotation.y = side * -0.35;
      g.add(earGroup);
      ears.push(earGroup);

      // 우아하게 위로 휘어진 곡선 상아 (TubeGeometry)
      const tuskCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.65, 3.55, 3.95),
        new THREE.Vector3(side * 0.92, 3.12, 4.95),
        new THREE.Vector3(side * 1.08, 3.38, 5.82)
      ]);
      const tusk = new THREE.Mesh(new THREE.TubeGeometry(tuskCurve, 12, 0.19, 8, false), ivoryMat);
      g.add(tusk);
      const tuskTip = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.65, 8), ivoryMat);
      tuskTip.position.set(side * 1.12, 3.56, 6.08);
      tuskTip.rotation.x = 1.15;
      tuskTip.rotation.z = side * -0.25;
      g.add(tuskTip);
    });

    // S자 곡선으로 부드럽게 휘어진 코끼리 코 (TubeGeometry + 끝부분 나팔구!)
    const trunk = new THREE.Group();
    trunk.position.set(0, 3.85, 4.18);
    const trunkCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.0, 0.0),
      new THREE.Vector3(0, -1.05, 0.45),
      new THREE.Vector3(0, -2.15, 0.62),
      new THREE.Vector3(0, -2.65, 1.18),
      new THREE.Vector3(0, -2.35, 1.55)
    ]);
    const trunkMesh = new THREE.Mesh(new THREE.TubeGeometry(trunkCurve, 16, 0.36, 10, false), skinMat);
    trunkMesh.castShadow = true;
    trunk.add(trunkMesh);
    const trunkTip = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 8), skinDark);
    trunkTip.position.set(0, -2.35, 1.58);
    trunk.add(trunkTip);
    g.add(trunk);

    // 4개의 튼튼한 기둥 다리 + 발바닥 쿠션 + 흰 발톱 3개씩!
    [[-1.22, 1.62], [1.22, 1.62], [-1.22, -1.58], [1.22, -1.58]].forEach(([x, z]) => {
      const upperLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.62, 1.5, 10), skinMat);
      upperLeg.position.set(x, 2.05, z);
      upperLeg.castShadow = true;
      g.add(upperLeg);
      const lowerLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.68, 1.25, 10), skinDark);
      lowerLeg.position.set(x, 0.72, z);
      lowerLeg.castShadow = true;
      g.add(lowerLeg);
      for (let n = -1; n <= 1; n++) {
        const nail = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.24, 0.24), ivoryMat);
        nail.position.set(x + n * 0.28, 0.14, z + 0.62);
        g.add(nail);
      }
    });

    // 꼬리 + 끝 털뭉치
    const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.08, 1.75, 6), skinDark);
    tail.position.set(0, 2.65, -3.22);
    tail.rotation.x = 0.28;
    g.add(tail);
    const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.55, 6), eyeDark);
    tuft.position.set(0, 1.75, -3.55);
    g.add(tuft);

    g.scale.setScalar(scale);
    return { group: g, ears, trunk };
  }

  function makeEgyptianReliefTexture() {
    const c = document.createElement('canvas');
    c.width = 1024;
    c.height = 512;
    const ctx = c.getContext('2d');

    // 사암 벽면 바탕 + 풍화된 석재 질감
    const grad = ctx.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0, '#c9a672');
    grad.addColorStop(0.5, '#d8b784');
    grad.addColorStop(1, '#b9905c');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1024, 512);

    // 상하단 고대 석재 테두리 홈
    ctx.fillStyle = '#8b6234';
    ctx.fillRect(0, 0, 1024, 24);
    ctx.fillRect(0, 488, 1024, 24);
    ctx.strokeStyle = '#754e24';
    ctx.lineWidth = 6;
    ctx.strokeRect(18, 34, 988, 444);

    // 부조 조각 스타일 도우미
    ctx.fillStyle = '#a47542';
    ctx.strokeStyle = '#633f1b';
    ctx.lineWidth = 5;

    // 1) 좌측: 이중 왕관을 쓰고 무릎 꿇어 봉헌하는 파라오 (image_337ac6 참고!)
    ctx.beginPath();
    ctx.moveTo(155, 455); ctx.lineTo(270, 455); ctx.lineTo(245, 360);
    ctx.lineTo(205, 340); ctx.lineTo(220, 225); ctx.lineTo(145, 225);
    ctx.lineTo(155, 355); ctx.closePath();
    ctx.fill(); ctx.stroke();
    // 머리 & 이중 왕관
    ctx.beginPath(); ctx.arc(195, 180, 34, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(160, 165); ctx.lineTo(135, 72); ctx.lineTo(215, 118); ctx.lineTo(228, 168); ctx.closePath();
    ctx.fill(); ctx.stroke();
    // 봉헌하는 두 팔 & 제물 그릇
    ctx.beginPath();
    ctx.moveTo(215, 240); ctx.lineTo(285, 265); ctx.lineTo(325, 200);
    ctx.lineWidth = 18; ctx.strokeStyle = '#a47542'; ctx.stroke();
    ctx.lineWidth = 4; ctx.strokeStyle = '#633f1b';
    ctx.beginPath(); ctx.arc(335, 185, 32, 0, Math.PI); ctx.fill(); ctx.stroke();

    // 2) 중앙: 빵과 그릇이 쌓인 제단 탁자 + 상단 쌍둥이 왕실 카르투슈(상형문자 타원)
    ctx.fillStyle = '#9c6e3b';
    ctx.fillRect(365, 330, 220, 18);
    ctx.fillRect(385, 348, 18, 108);
    ctx.fillRect(548, 348, 18, 108);
    ctx.strokeRect(365, 330, 220, 18);
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.ellipse(408 + i * 44, 292, 22, 34, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
    }
    ctx.beginPath(); ctx.arc(475, 222, 42, 0, Math.PI); ctx.fill(); ctx.stroke();

    // 쌍둥이 카르투슈
    [432, 528].forEach((cx) => {
      ctx.strokeStyle = '#633f1b';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.roundRect(cx - 34, 52, 68, 128, 34);
      ctx.stroke();
      ctx.fillStyle = '#633f1b';
      ctx.font = 'bold 26px serif';
      ctx.textAlign = 'center';
      ctx.fillText('☀', cx, 92);
      ctx.fillText('☥', cx, 126);
      ctx.fillText('▲', cx, 160);
    });

    // 3) 우측: 왕좌에 앉아 지팡이(와스 홀)를 든 이집트 신 (image_337ac6 참고!)
    ctx.fillStyle = '#a47542';
    ctx.strokeStyle = '#633f1b';
    ctx.lineWidth = 5;
    // 왕좌 & 기단
    ctx.fillRect(745, 315, 145, 140);
    ctx.strokeRect(745, 315, 145, 140);
    ctx.fillRect(625, 428, 285, 30);
    ctx.strokeRect(625, 428, 285, 30);
    // 앉아있는 신의 몸체와 다리
    ctx.beginPath();
    ctx.moveTo(675, 428); ctx.lineTo(680, 300); ctx.lineTo(765, 295);
    ctx.lineTo(775, 195); ctx.lineTo(848, 195); ctx.lineTo(845, 340);
    ctx.lineTo(725, 345); ctx.lineTo(720, 428); ctx.closePath();
    ctx.fill(); ctx.stroke();
    // 신의 머리 & 턱수염 & 와스 지팡이
    ctx.beginPath(); ctx.arc(812, 145, 38, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#3b2410';
    ctx.fillRect(768, 172, 10, 26);
    ctx.strokeStyle = '#633f1b';
    ctx.lineWidth = 8;
    ctx.beginPath(); ctx.moveTo(692, 155); ctx.lineTo(692, 422); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(678, 162); ctx.lineTo(692, 138); ctx.lineTo(712, 158); ctx.stroke();

    // 우측 끝 상형문자 기둥
    ctx.fillStyle = '#6e4922';
    ctx.font = 'bold 28px serif';
    ['☥', '◈', '☀', '▲', '❖', '☥', '☀'].forEach((g, idx) => {
      ctx.fillText(g, 956, 95 + idx * 56);
    });

    const tex = new THREE.CanvasTexture(c);
    return tex;
  }

  function makeHieroglyphTexture() {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 512;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#d8b482';
    ctx.fillRect(0, 0, 128, 512);
    ctx.strokeStyle = '#9c7344';
    ctx.lineWidth = 3;
    ctx.strokeRect(10, 10, 108, 492);
    ctx.fillStyle = '#785028';
    ctx.font = 'bold 26px serif';
    ctx.textAlign = 'center';
    const glyphs = ['☥', '𓂀', '☀', '◈', '▲', '❖', '☥', '☀', '◈', '▲', '❖', '☥'];
    glyphs.forEach((sym, i) => {
      ctx.fillText(sym, 64, 48 + i * 38);
      ctx.beginPath();
      ctx.moveTo(22, 60 + i * 38);
      ctx.lineTo(106, 60 + i * 38);
      ctx.stroke();
    });
    const tex = new THREE.CanvasTexture(c);
    return tex;
  }

  function buildEgyptianObelisk(stoneMat, goldMat, glyphTex) {
    const g = new THREE.Group();
    const shaftMat = new THREE.MeshStandardMaterial({ map: glyphTex, roughness: 0.82 });
    const base1 = new THREE.Mesh(new THREE.BoxGeometry(5.6, 1.6, 5.6), stoneMat);
    base1.position.y = 0.8;
    base1.castShadow = true;
    g.add(base1);
    const base2 = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.8, 4.2), stoneMat);
    base2.position.y = 2.5;
    base2.castShadow = true;
    g.add(base2);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 2.05, 24, 4), shaftMat);
    shaft.rotation.y = Math.PI / 4;
    shaft.position.y = 15.4;
    shaft.castShadow = true;
    g.add(shaft);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(1.15, 3.2, 4), goldMat);
    tip.rotation.y = Math.PI / 4;
    tip.position.y = 29.0;
    g.add(tip);
    return g;
  }

  function buildLongDesertFountain(stoneMat, trimMat) {
    const g = new THREE.Group();
    const waterTex = ProceduralTextures.lakeWater();
    waterTex.wrapS = THREE.RepeatWrapping;
    waterTex.wrapT = THREE.RepeatWrapping;
    waterTex.repeat.set(3, 1.5);
    const fallMat = new THREE.MeshStandardMaterial({
      map: waterTex,
      color: 0x7dd3fc,
      emissive: 0x0284c7,
      emissiveIntensity: 0.35,
      transparent: true,
      opacity: 0.86,
      roughness: 0.12
    });
    const poolMat = new THREE.MeshStandardMaterial({
      map: waterTex,
      color: 0x38bdf8,
      emissive: 0x0369a1,
      emissiveIntensity: 0.25,
      roughness: 0.1
    });
    const foamMat = new THREE.MeshStandardMaterial({ color: 0xe0f2fe, emissive: 0xbae6fd, emissiveIntensity: 0.4, transparent: true, opacity: 0.85 });

    // 긴 사암 분수대 벽 (길이 38, 높이 5.6) + 하부 수조
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(4.2, 5.6, 38), stoneMat);
    backWall.position.set(2.2, 2.8, 0);
    backWall.castShadow = true;
    g.add(backWall);

    // 상단 석재 물줄기 기둥 5개 (참고 이미지처럼!)
    for (let i = -2; i <= 2; i++) {
      const cap = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.6, 2.2), trimMat);
      cap.position.set(1.2, 6.2, i * 7.8);
      g.add(cap);
    }

    // 도로 방향(-X)으로 쏟아져 내리는 폭포수 커튼!
    const curtain = new THREE.Mesh(new THREE.BoxGeometry(0.45, 5.2, 35.5), fallMat);
    curtain.position.set(0.05, 2.85, 0);
    g.add(curtain);

    // 하부 긴 수조 테두리 + 반짝이는 물면 + 하얀 물보라 거품
    const basinRim = new THREE.Mesh(new THREE.BoxGeometry(7.2, 1.0, 40), trimMat);
    basinRim.position.set(-1.2, 0.5, 0);
    g.add(basinRim);
    const basinWater = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.2, 38), poolMat);
    basinWater.position.set(-1.4, 1.02, 0);
    g.add(basinWater);
    const foam = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.35, 35.5), foamMat);
    foam.position.set(-0.2, 1.15, 0);
    g.add(foam);

    return { group: g, waterTex };
  }

  function buildAliBabaTreasureCave(stoneMat, goldMat) {
    const g = new THREE.Group();
    const rockMat = new THREE.MeshStandardMaterial({ color: 0x9c7244, roughness: 0.94, flatShading: true });
    const darkCaveMat = new THREE.MeshStandardMaterial({ color: 0x1c1208, roughness: 0.98 });
    const goldGlow = new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xca8a04, emissiveIntensity: 0.5, metalness: 0.8, roughness: 0.2 });

    // 거대 사막 바위산 & "열려라 참깨!" 보물 동굴 입구
    const cliff = new THREE.Mesh(new THREE.DodecahedronGeometry(14, 1), rockMat);
    cliff.scale.set(1.55, 1.05, 0.85);
    cliff.position.set(0, 9.5, 10);
    cliff.castShadow = true;
    g.add(cliff);

    const caveHole = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 6.2, 4.5, 10, 1, false, 0, Math.PI), darkCaveMat);
    caveHole.rotation.z = Math.PI / 2;
    caveHole.rotation.y = Math.PI / 2;
    caveHole.position.set(0, 0.2, 0.5);
    g.add(caveHole);
    const caveBack = new THREE.Mesh(new THREE.BoxGeometry(11.2, 8.8, 3.0), darkCaveMat);
    caveBack.position.set(0, 4.4, 2.2);
    g.add(caveBack);

    // 옆으로 굴려져 열린 커다란 동굴 문 바위
    const doorBoulder = new THREE.Mesh(new THREE.DodecahedronGeometry(5.2, 0), stoneMat);
    doorBoulder.position.set(-10.5, 4.2, 1.5);
    doorBoulder.castShadow = true;
    g.add(doorBoulder);

    // 동굴 안 반짝이는 황금 보물 더미
    const caveGold = new THREE.Mesh(new THREE.ConeGeometry(4.6, 3.2, 9), goldGlow);
    caveGold.position.set(0, 1.4, 1.2);
    g.add(caveGold);

    // 도적 두목 (양팔을 번쩍 들고 "열려라 참깨!" 자세!)
    const leader = buildMerchantRider(0xbe123c, 0x0f172a);
    leader.scale.setScalar(1.85);
    leader.position.set(0, 0, -4.8);
    [-1, 1].forEach((side) => {
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.16, 1.15, 6), new THREE.MeshStandardMaterial({ color: 0xd99b66 }));
      arm.position.set(side * 0.65, 1.55, 0);
      arm.rotation.z = side * -0.55;
      leader.add(arm);
    });
    g.add(leader);

    // 29명의 도적들 (두목 포함 총 30인의 도적! 보따리를 메고 동굴 앞에 집결)
    const vestColors = [0x15803d, 0x7c2d12, 0x1d4ed8, 0x991b1b, 0x6d28d9, 0xb45309];
    const sackMat = new THREE.MeshStandardMaterial({ color: 0xd6b07c, roughness: 0.9 });
    for (let i = 0; i < 29; i++) {
      const row = Math.floor(i / 10);
      const col = (i % 10) - 4.5;
      const thief = buildMerchantRider(vestColors[i % vestColors.length], i % 2 === 0 ? 0xfef3c7 : 0xe2e8f0);
      thief.scale.setScalar(1.38);
      const tx = col * 3.1 + (row % 2) * 1.1;
      const tz = -8.5 - row * 3.4 + Math.abs(col) * 0.35;
      thief.position.set(tx, 0, tz);
      thief.rotation.y = Math.atan2(-tx, -tz + 2);
      // 어깨 위 보물 보따리
      const sack = new THREE.Mesh(new THREE.SphereGeometry(0.45, 7, 6), sackMat);
      sack.scale.set(1.15, 0.85, 0.9);
      sack.position.set(0.42, 1.35, -0.25);
      thief.add(sack);
      g.add(thief);
    }

    // 바위 뒤에 숨어 지켜보는 알리바바 (파란 조끼 + 흰 터번!)
    const hideRock = new THREE.Mesh(new THREE.DodecahedronGeometry(2.6, 0), rockMat);
    hideRock.position.set(17.5, 1.8, -9.5);
    g.add(hideRock);
    const alibaba = buildMerchantRider(0x2563eb, 0xf8fafc);
    alibaba.scale.setScalar(1.55);
    alibaba.position.set(19.2, 0, -11.2);
    alibaba.rotation.y = -0.9;
    g.add(alibaba);

    return g;
  }

  function buildSoaringEagle(scale = 1.0) {
    const g = new THREE.Group();
    const brownMat = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.85, flatShading: true });
    const darkWing = new THREE.MeshStandardMaterial({ color: 0x291205, roughness: 0.88, side: THREE.DoubleSide });
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.7 });
    const beakMat  = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.5 });

    const body = new THREE.Mesh(new THREE.ConeGeometry(0.65, 2.8, 7), brownMat);
    body.rotation.x = Math.PI / 2;
    g.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.48, 8, 8), whiteMat);
    head.position.set(0, 0.15, 1.45);
    g.add(head);
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.55, 6), beakMat);
    beak.rotation.x = Math.PI / 2;
    beak.position.set(0, 0.1, 1.95);
    g.add(beak);
    const tail = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.1, 1.1), whiteMat);
    tail.position.set(0, 0.05, -1.65);
    g.add(tail);

    const wings = [];
    [-1, 1].forEach((side) => {
      const wg = new THREE.Group();
      wg.position.set(side * 0.45, 0.15, 0.1);
      const wingMesh = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.12, 1.35), darkWing);
      wingMesh.position.set(side * 1.8, 0, -0.1);
      wg.add(wingMesh);
      g.add(wg);
      wings.push({ group: wg, side });
    });

    g.scale.setScalar(scale);
    return { group: g, wings };
  }

  function buildMerchantRider(robeHex, turbanHex) {
    const g = new THREE.Group();
    const robeMat = new THREE.MeshStandardMaterial({ color: robeHex, roughness: 0.8 });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xd99b66, roughness: 0.75 });
    const turbMat = new THREE.MeshStandardMaterial({ color: turbanHex, roughness: 0.75 });

    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.56, 1.45, 8), robeMat);
    body.position.y = 0.72;
    body.castShadow = true;
    g.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.36, 8, 8), skinMat);
    head.position.y = 1.72;
    g.add(head);
    const turban = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.16, 6, 10), turbMat);
    turban.rotation.x = Math.PI / 2;
    turban.position.y = 1.92;
    g.add(turban);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.34, 8, 6), turbMat);
    cap.position.y = 1.95;
    g.add(cap);
    return g;
  }

  function buildPalmTree(scale = 1.0) {
    const g = new THREE.Group();
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x8b5a2b, roughness: 0.88, flatShading: true });
    const leafDark = new THREE.MeshStandardMaterial({ color: 0x1b5e20, roughness: 0.72, side: THREE.DoubleSide });
    const leafMid  = new THREE.MeshStandardMaterial({ color: 0x2e7d32, roughness: 0.72, side: THREE.DoubleSide });
    const leafBright = new THREE.MeshStandardMaterial({ color: 0x4caf50, roughness: 0.72, side: THREE.DoubleSide });
    const cocoMat = new THREE.MeshStandardMaterial({ color: 0x6b3e26, roughness: 0.85 });

    let curY = 0, curX = 0;
    for (let i = 0; i < 6; i++) {
      const seg = new THREE.Mesh(
        new THREE.CylinderGeometry((0.54 - i * 0.05) * scale, (0.64 - i * 0.05) * scale, 1.62 * scale, 7),
        trunkMat
      );
      seg.position.set(curX, curY + 0.8 * scale, 0);
      seg.rotation.z = -0.055 * i;
      seg.castShadow = true;
      g.add(seg);
      curY += 1.5 * scale;
      curX += 0.13 * i * scale;
    }

    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const c = new THREE.Mesh(new THREE.SphereGeometry(0.36 * scale, 7, 7), cocoMat);
      c.position.set(curX + Math.cos(a) * 0.48 * scale, curY - 0.12 * scale, Math.sin(a) * 0.48 * scale);
      g.add(c);
    }

    // 풍성한 2단 야자수 잎 14장! (하단 8장 넓게 늘어짐 + 상단 6장 힘차게 솟음)
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const fg = new THREE.Group();
      fg.position.set(curX, curY + 0.08 * scale, 0);
      fg.rotation.y = a;
      const mat = i % 2 === 0 ? leafDark : leafMid;
      const f1 = new THREE.Mesh(new THREE.BoxGeometry(1.18 * scale, 0.1 * scale, 3.8 * scale), mat);
      f1.position.set(0, 0.35 * scale, 1.75 * scale);
      f1.rotation.x = -0.22;
      fg.add(f1);
      const f2 = new THREE.Mesh(new THREE.BoxGeometry(0.88 * scale, 0.09 * scale, 3.0 * scale), leafBright);
      f2.position.set(0, -0.45 * scale, 4.35 * scale);
      f2.rotation.x = 0.48;
      fg.add(f2);
      g.add(fg);
    }
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.35;
      const fg = new THREE.Group();
      fg.position.set(curX, curY + 0.35 * scale, 0);
      fg.rotation.y = a;
      const f1 = new THREE.Mesh(new THREE.BoxGeometry(0.95 * scale, 0.1 * scale, 3.0 * scale), leafBright);
      f1.position.set(0, 0.85 * scale, 1.35 * scale);
      f1.rotation.x = -0.58;
      fg.add(f1);
      const f2 = new THREE.Mesh(new THREE.BoxGeometry(0.7 * scale, 0.09 * scale, 2.2 * scale), leafMid);
      f2.position.set(0, 0.88 * scale, 3.45 * scale);
      f2.rotation.x = 0.18;
      fg.add(f2);
      g.add(fg);
    }
    return g;
  }

  function makeShoutSprite(text, borderHex, textHex, canvasW = 180, scaleX = 4.1, posY = 5.5) {
    const c = document.createElement('canvas');
    c.width = canvasW;
    c.height = 88;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.roundRect(10, 10, canvasW - 20, 64, 22);
    ctx.fill();
    ctx.strokeStyle = borderHex;
    ctx.lineWidth = 6;
    ctx.stroke();
    ctx.fillStyle = textHex;
    ctx.font = (canvasW > 240 ? 'bold 28px sans-serif' : 'bold 33px sans-serif');
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, canvasW * 0.5, 43);
    const tex = new THREE.CanvasTexture(c);
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
    sp.scale.set(scaleX, 1.95, 1);
    sp.position.set(0, posY, 0);
    sp.visible = false;
    return sp;
  }

  function buildCamel(scale = 1.0) {
    const g = new THREE.Group();
    const furMat = new THREE.MeshStandardMaterial({ color: 0xc89653, roughness: 0.85, flatShading: true });
    const furDark = new THREE.MeshStandardMaterial({ color: 0xa67437, roughness: 0.88 });
    const hoofMat = new THREE.MeshStandardMaterial({ color: 0x452811, roughness: 0.9 });
    const carpetMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.7 });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.5 });

    const body = new THREE.Mesh(new THREE.SphereGeometry(1.18, 12, 10), furMat);
    body.scale.set(0.82, 0.78, 1.45);
    body.position.set(0, 2.55, 0);
    body.castShadow = true;
    g.add(body);

    const hump = new THREE.Mesh(new THREE.SphereGeometry(0.88, 10, 8), furDark);
    hump.scale.set(0.78, 1.12, 1.02);
    hump.position.set(0, 3.45, -0.15);
    g.add(hump);

    const blanket = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.55, 1.45), carpetMat);
    blanket.position.set(0, 3.05, -0.15);
    g.add(blanket);
    const goldEdge = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.12, 1.48), trimMat);
    goldEdge.position.set(0, 2.8, -0.15);
    g.add(goldEdge);

    const neckLow = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.5, 1.4, 8), furMat);
    neckLow.position.set(0, 2.85, 1.65);
    neckLow.rotation.x = 0.88;
    g.add(neckLow);
    const neckUp = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.36, 1.55, 8), furMat);
    neckUp.position.set(0, 3.68, 2.25);
    neckUp.rotation.x = 0.18;
    g.add(neckUp);

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.64, 1.28), furMat);
    head.position.set(0, 4.45, 2.68);
    g.add(head);
    [-0.28, 0.28].forEach((x) => {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.14, 6, 6), furDark);
      ear.position.set(x, 4.82, 2.35);
      g.add(ear);
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 6), hoofMat);
      eye.position.set(x * 1.15, 4.55, 2.88);
      g.add(eye);
    });

    const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 1.1, 6), furDark);
    tail.position.set(0, 2.15, -1.78);
    tail.rotation.x = 0.25;
    g.add(tail);

    [[-0.58, 1.02], [0.58, 1.02], [-0.58, -1.02], [0.58, -1.02]].forEach(([x, z]) => {
      const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.18, 1.15, 7), furMat);
      upper.position.set(x, 1.65, z);
      g.add(upper);
      const lower = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.14, 1.1, 7), furMat);
      lower.position.set(x, 0.62, z);
      g.add(lower);
      const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.22, 7), hoofMat);
      hoof.position.set(x, 0.11, z);
      g.add(hoof);
    });

    const shoutSprite = makeShoutSprite('낙타~!', '#d97706', '#92400e');
    g.add(shoutSprite);
    g.scale.setScalar(scale);
    return { group: g, shoutSprite };
  }

  function buildMummy(scale = 1.25) {
    const g = new THREE.Group();
    const wrapMat = new THREE.MeshStandardMaterial({ color: 0xf5f0d6, roughness: 0.85 });
    const wrapDark = new THREE.MeshStandardMaterial({ color: 0xd6cfb0, roughness: 0.9 });
    const gapMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 });
    const eyeGlow = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0ea5e9, emissiveIntensity: 0.9 });

    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.78, 1.75, 10), wrapMat);
    torso.position.y = 1.65;
    torso.castShadow = true;
    g.add(torso);
    for (let y = 1.05; y <= 2.25; y += 0.35) {
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.74, 0.08, 6, 12), wrapDark);
      band.rotation.x = Math.PI / 2 + (y * 0.2);
      band.position.y = y;
      g.add(band);
    }

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.85, 12, 12), wrapMat);
    head.position.y = 3.15;
    head.castShadow = true;
    g.add(head);
    const faceSlit = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.38, 0.35), gapMat);
    faceSlit.position.set(0, 3.15, 0.68);
    g.add(faceSlit);
    [-0.28, 0.28].forEach((x) => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 8), eyeGlow);
      eye.position.set(x, 3.16, 0.84);
      g.add(eye);
    });

    [-0.85, 0.85].forEach((x) => {
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.2, 1.3, 8), wrapMat);
      arm.position.set(x, 2.2, 0.55);
      arm.rotation.x = Math.PI * 0.42;
      g.add(arm);
    });
    [-0.36, 0.36].forEach((x) => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.24, 0.95, 8), wrapMat);
      leg.position.set(x, 0.48, 0);
      g.add(leg);
    });

    const shoutSprite = makeShoutSprite('크아아!', '#dc2626', '#991b1b');
    g.add(shoutSprite);
    g.scale.setScalar(scale);
    return { group: g, shoutSprite };
  }

  function buildBrazier() {
    const g = new THREE.Group();
    const bowl = new THREE.Mesh(
      new THREE.CylinderGeometry(1.4, 0.7, 1.2, 8),
      new THREE.MeshStandardMaterial({ color: 0x451a03, metalness: 0.5, roughness: 0.5 })
    );
    bowl.position.y = 1.2;
    g.add(bowl);
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.95, 2.4, 7), new THREE.MeshBasicMaterial({ color: 0xf97316 }));
    flame.position.y = 2.8;
    g.add(flame);
    const inner = new THREE.Mesh(new THREE.ConeGeometry(0.52, 1.6, 6), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
    inner.position.y = 2.55;
    g.add(inner);
    return { group: g, flame };
  }

  function buildGrandOsirisTemple(stoneMat, trimMat, goldMat) {
    const g = new THREE.Group();
    const step1 = new THREE.Mesh(new THREE.BoxGeometry(68, 2.0, 56), trimMat);
    step1.position.y = 1.0;
    step1.receiveShadow = true;
    g.add(step1);
    const step2 = new THREE.Mesh(new THREE.BoxGeometry(62, 2.0, 50), stoneMat);
    step2.position.y = 3.0;
    step2.receiveShadow = true;
    g.add(step2);

    const sanctum = new THREE.Mesh(new THREE.BoxGeometry(38, 22, 30), stoneMat);
    sanctum.position.set(0, 15.0, -4);
    sanctum.castShadow = true;
    g.add(sanctum);
    const portalDark = new THREE.Mesh(
      new THREE.BoxGeometry(11, 14, 1.2),
      new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.9 })
    );
    portalDark.position.set(0, 11.0, 11.2);
    g.add(portalDark);

    const cols = [
      [-26, 20], [-16, 20], [-6, 20], [6, 20], [16, 20], [26, 20],
      [-26,  8], [ 26,  8], [-26, -4], [26, -4], [-26, -16], [26, -16],
      [-14, -20], [0, -20], [14, -20]
    ];
    cols.forEach(([x, z]) => {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.9, 1.6, 10), trimMat);
      base.position.set(x, 4.8, z);
      g.add(base);
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(2.0, 2.3, 21.5, 12), stoneMat);
      shaft.position.set(x, 16.0, z);
      shaft.castShadow = true;
      g.add(shaft);
      const lotusCap = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 2.0, 3.0, 12), trimMat);
      lotusCap.position.set(x, 28.0, z);
      g.add(lotusCap);
    });

    const architrave = new THREE.Mesh(new THREE.BoxGeometry(60, 4.2, 46), stoneMat);
    architrave.position.set(0, 31.2, 0);
    architrave.castShadow = true;
    g.add(architrave);
    const cornice = new THREE.Mesh(new THREE.BoxGeometry(64, 2.2, 50), trimMat);
    cornice.position.set(0, 34.2, 0);
    g.add(cornice);

    const sunDisk = new THREE.Mesh(new THREE.SphereGeometry(2.8, 14, 14), goldMat);
    sunDisk.position.set(0, 31.4, 23.8);
    g.add(sunDisk);
    [-6.5, 6.5].forEach((x) => {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(9.5, 1.8, 0.8), goldMat);
      wing.position.set(x, 31.4, 23.6);
      wing.rotation.z = x < 0 ? 0.14 : -0.14;
      g.add(wing);
    });

    const flames = [];
    [-22, 22].forEach((x) => {
      const obShaft = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 2.1, 24, 4), stoneMat);
      obShaft.rotation.y = Math.PI / 4;
      obShaft.position.set(x, 12, 32);
      obShaft.castShadow = true;
      g.add(obShaft);
      const obTip = new THREE.Mesh(new THREE.ConeGeometry(1.55, 3.6, 4), goldMat);
      obTip.rotation.y = Math.PI / 4;
      obTip.position.set(x, 25.8, 32);
      g.add(obTip);

      const br = buildBrazier();
      br.group.position.set(x * 0.55, 4.0, 26);
      g.add(br.group);
      flames.push(br.flame);
    });

    return { group: g, flames };
  }

  function buildGreatSphinx(stoneMat, trimMat, goldMat) {
    const g = new THREE.Group();
    const lapisMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.45, metalness: 0.25 });

    const plinth = new THREE.Mesh(new THREE.BoxGeometry(24, 2.8, 44), trimMat);
    plinth.position.y = 1.4;
    plinth.receiveShadow = true;
    g.add(plinth);

    const body = new THREE.Mesh(new THREE.BoxGeometry(14.5, 11.5, 25), stoneMat);
    body.position.set(0, 8.2, -4.5);
    body.castShadow = true;
    g.add(body);
    const chest = new THREE.Mesh(new THREE.CylinderGeometry(6.8, 8.2, 13.5, 12), stoneMat);
    chest.position.set(0, 9.2, 8.5);
    chest.castShadow = true;
    g.add(chest);
    [-7.8, 7.8].forEach((x) => {
      const haunch = new THREE.Mesh(new THREE.SphereGeometry(5.2, 10, 10), stoneMat);
      haunch.scale.set(0.7, 1.0, 1.5);
      haunch.position.set(x, 6.2, -10.5);
      g.add(haunch);
    });

    [-5.2, 5.2].forEach((x) => {
      const paw = new THREE.Mesh(new THREE.BoxGeometry(4.4, 3.8, 16.5), stoneMat);
      paw.position.set(x, 4.5, 14.5);
      paw.castShadow = true;
      g.add(paw);
      for (let t = -1.5; t <= 1.5; t += 0.75) {
        const toe = new THREE.Mesh(new THREE.SphereGeometry(0.72, 7, 7), trimMat);
        toe.scale.set(0.75, 0.9, 1.4);
        toe.position.set(x + t, 3.6, 22.8);
        g.add(toe);
      }
    });

    const nemes = new THREE.Mesh(new THREE.ConeGeometry(8.2, 11.2, 4), stoneMat);
    nemes.rotation.y = Math.PI / 4;
    nemes.position.set(0, 18.8, 9.5);
    g.add(nemes);
    [-1, 1].forEach((s) => {
      const flap = new THREE.Mesh(new THREE.BoxGeometry(2.6, 7.6, 3.4), lapisMat);
      flap.position.set(s * 4.8, 16.2, 10.6);
      flap.rotation.z = s * -0.18;
      g.add(flap);
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.8, 3.5), goldMat);
      stripe.position.set(s * 4.8, 17.5, 10.6);
      stripe.rotation.z = s * -0.18;
      g.add(stripe);
    });

    const face = new THREE.Mesh(new THREE.BoxGeometry(5.8, 6.8, 5.6), stoneMat);
    face.position.set(0, 18.2, 11.4);
    face.castShadow = true;
    g.add(face);
    [-1.4, 1.4].forEach((x) => {
      const eye = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.45, 0.4), lapisMat);
      eye.position.set(x, 19.2, 14.3);
      g.add(eye);
    });
    const nose = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.8, 0.85), trimMat);
    nose.position.set(0, 18.1, 14.4);
    g.add(nose);
    const mouth = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.42, 0.4), trimMat);
    mouth.position.set(0, 16.6, 14.3);
    g.add(mouth);
    const beard = new THREE.Mesh(new THREE.BoxGeometry(1.2, 2.8, 1.1), goldMat);
    beard.position.set(0, 14.5, 14.2);
    g.add(beard);
    const cobra = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.5, 1.1), goldMat);
    cobra.position.set(0, 22.4, 14.1);
    g.add(cobra);

    return g;
  }

  function buildEgyptianGodStatue(stoneMat, trimMat, goldMat) {
    const g = new THREE.Group();
    const lapisMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.45 });

    const ped1 = new THREE.Mesh(new THREE.BoxGeometry(6.4, 1.4, 6.4), trimMat);
    ped1.position.y = 0.7;
    g.add(ped1);
    const ped2 = new THREE.Mesh(new THREE.BoxGeometry(5.2, 1.6, 5.2), stoneMat);
    ped2.position.y = 2.2;
    g.add(ped2);
    const backSlab = new THREE.Mesh(new THREE.BoxGeometry(4.2, 15.0, 1.5), trimMat);
    backSlab.position.set(0, 10.4, -1.35);
    g.add(backSlab);

    [-0.95, 0.95].forEach((x) => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.72, 6.2, 8), stoneMat);
      leg.position.set(x, 6.0, 0.25);
      g.add(leg);
    });
    const kilt = new THREE.Mesh(new THREE.BoxGeometry(3.5, 2.6, 2.4), goldMat);
    kilt.position.set(0, 8.6, 0.25);
    g.add(kilt);

    const torso = new THREE.Mesh(new THREE.BoxGeometry(4.2, 4.8, 2.4), stoneMat);
    torso.position.set(0, 12.2, 0.25);
    torso.castShadow = true;
    g.add(torso);
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(2.15, 2.35, 0.75, 10), lapisMat);
    collar.position.set(0, 14.3, 0.3);
    g.add(collar);
    [-2.45, 2.45].forEach((x) => {
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.48, 5.2, 8), stoneMat);
      arm.position.set(x, 11.4, 0.35);
      g.add(arm);
    });

    const head = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.9, 2.4), stoneMat);
    head.position.set(0, 16.0, 0.35);
    g.add(head);
    const headdress = new THREE.Mesh(new THREE.BoxGeometry(3.8, 3.2, 2.1), lapisMat);
    headdress.position.set(0, 16.1, -0.05);
    g.add(headdress);
    const crown = new THREE.Mesh(new THREE.ConeGeometry(1.5, 4.2, 8), goldMat);
    crown.position.set(0, 19.6, 0.25);
    g.add(crown);
    const beard = new THREE.Mesh(new THREE.BoxGeometry(0.6, 1.7, 0.6), goldMat);
    beard.position.set(0, 14.0, 1.65);
    g.add(beard);
    return g;
  }

  function buildTerracottaJar(scale = 1.0) {
    const g = new THREE.Group();
    const clayMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.8 });
    const rimMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.85 });
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.85 * scale, 10, 8), clayMat);
    body.scale.set(0.85, 1.25, 0.85);
    body.position.y = 0.95 * scale;
    g.add(body);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.38 * scale, 0.46 * scale, 0.6 * scale, 8), rimMat);
    neck.position.y = 2.0 * scale;
    g.add(neck);
    return g;
  }

  function buildDesertWell(stoneMat) {
    const g = new THREE.Group();
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 });
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(2.8, 3.1, 2.0, 12), stoneMat);
    ring.position.y = 1.0;
    g.add(ring);
    const water = new THREE.Mesh(
      new THREE.CircleGeometry(2.3, 12),
      new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.15, metalness: 0.3 })
    );
    water.rotation.x = -Math.PI / 2;
    water.position.y = 1.75;
    g.add(water);
    [-2.4, 2.4].forEach((x) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 5.2, 6), woodMat);
      post.position.set(x, 2.6, 0);
      g.add(post);
    });
    const roof = new THREE.Mesh(new THREE.ConeGeometry(4.2, 2.2, 4), woodMat);
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 6.0;
    g.add(roof);
    return g;
  }

  function buildBedouinCamp(stoneMat) {
    const g = new THREE.Group();
    const fabricMat = new THREE.MeshStandardMaterial({ color: 0x3b2a1e, roughness: 0.92, side: THREE.DoubleSide });
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x784421, roughness: 0.9 });
    const carpetMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.82 });
    const cushionMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.75 });

    const makeTent = () => {
      const t = new THREE.Group();
      const carpet = new THREE.Mesh(new THREE.BoxGeometry(22, 0.16, 12), carpetMat);
      carpet.position.y = 0.08;
      t.add(carpet);
      [-6.5, 0, 6.5].forEach((x, i) => {
        const peak = new THREE.Mesh(new THREE.ConeGeometry(6.0, i === 1 ? 4.2 : 3.4, 4), fabricMat);
        peak.position.set(x, 5.2, 0);
        peak.rotation.y = Math.PI / 4;
        peak.castShadow = true;
        t.add(peak);
      });
      const roofFlat = new THREE.Mesh(new THREE.BoxGeometry(22.5, 0.25, 10.6), fabricMat);
      roofFlat.position.y = 3.8;
      t.add(roofFlat);
      [[-10, -4.8], [0, -4.8], [10, -4.8], [-10, 4.8], [0, 4.8], [10, 4.8]].forEach(([x, z]) => {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 4.2, 6), poleMat);
        pole.position.set(x, 2.1, z);
        t.add(pole);
      });
      [[-6, 2.6], [-2.5, 2.6], [3.5, 2.6], [7, 2.6]].forEach(([x, z]) => {
        const cush = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.58, 1.3), cushionMat);
        cush.position.set(x, 0.44, z);
        t.add(cush);
      });
      return t;
    };

    const t1 = makeTent();
    g.add(t1);
    const t2 = makeTent();
    t2.position.set(34, 0, -10);
    t2.rotation.y = -0.45;
    g.add(t2);

    const well = buildDesertWell(stoneMat);
    well.position.set(17, 0, 10);
    g.add(well);
    const fire = buildBrazier();
    fire.group.position.set(16, -0.4, -3);
    g.add(fire.group);

    [[-12, 4, 1.1], [-10.5, 6, 0.85], [-13, 6.2, 0.95], [11, 7, 1.0],
     [12.8, 8.2, 0.8], [24, 4, 1.15], [26, 2.5, 0.9], [22, -6, 1.0]].forEach(([jx, jz, sc]) => {
      const jar = buildTerracottaJar(sc);
      jar.position.set(jx, 0, jz);
      g.add(jar);
    });

    return { group: g, flame: fire.flame };
  }

  function buildDesertSpectator(robeColor, hasFlag = false) {
    const g = new THREE.Group();
    const robeMat = new THREE.MeshStandardMaterial({ color: robeColor, roughness: 0.75 });
    const headCloth = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.7 });
    const ringMat = new THREE.MeshStandardMaterial({ color: 0x0f172a });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xe6b88a });

    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.65, 1.5, 8), robeMat);
    body.position.y = 0.75;
    g.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.42, 8, 8), skinMat);
    head.position.y = 1.75;
    g.add(head);
    const hood = new THREE.Mesh(new THREE.ConeGeometry(0.54, 0.85, 8), headCloth);
    hood.position.y = 1.98;
    g.add(hood);
    const agal = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.06, 6, 12), ringMat);
    agal.rotation.x = Math.PI / 2;
    agal.position.y = 2.08;
    g.add(agal);
    [-0.55, 0.55].forEach((x) => {
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.85, 6), robeMat);
      arm.position.set(x, 1.38, 0);
      arm.rotation.z = x < 0 ? 0.65 : -0.65;
      g.add(arm);
    });
    if (hasFlag) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.7, 5), new THREE.MeshStandardMaterial({ color: 0x78350f }));
      pole.position.set(0.8, 2.1, 0);
      g.add(pole);
      const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.58), new THREE.MeshStandardMaterial({ color: 0xf59e0b, side: THREE.DoubleSide }));
      flag.position.set(1.28, 2.6, 0);
      g.add(flag);
    }
    return g;
  }

  function buildDesertGrandstand(stoneMat, trimMat) {
    const g = new THREE.Group();
    const specs = [];
    const robeCols = [0xf8fafc, 0xd97706, 0x0d9488, 0xb91c1c, 0x3b82f6, 0xf59e0b];

    for (let row = 0; row < 3; row++) {
      const tier = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.3 + row * 1.1, 36), row % 2 === 0 ? stoneMat : trimMat);
      tier.position.set(-row * 3.1, (1.3 + row * 1.1) * 0.5, 0);
      tier.castShadow = true;
      tier.receiveShadow = true;
      g.add(tier);

      for (let i = 0; i < 8; i++) {
        const sp = buildDesertSpectator(robeCols[(row * 3 + i) % robeCols.length], (row + i) % 3 === 0);
        const topY = 1.3 + row * 1.1;
        sp.position.set(-row * 3.1 + 0.4, topY, -15 + i * 4.2);
        sp.rotation.y = Math.PI * 0.5;
        g.add(sp);
        specs.push({ mesh: sp, baseY: topY, phase: row * 1.4 + i * 0.65 });
      }
    }

    const woodMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.85 });
    const canopyMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.75, side: THREE.DoubleSide });
    [-16, 0, 16].forEach((z) => {
      const p1 = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 7.6, 6), woodMat);
      p1.position.set(-7.8, 3.8, z);
      g.add(p1);
      const p2 = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 6.4, 6), woodMat);
      p2.position.set(1.2, 3.2, z);
      g.add(p2);
    });
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(11.5, 0.25, 37), canopyMat);
    canopy.position.set(-3.4, 7.2, 0);
    canopy.rotation.z = -0.14;
    canopy.castShadow = true;
    g.add(canopy);

    return { group: g, specs };
  }


  function buildEgyptianWaterfallArch(stoneMat, trimMat, goldMat, glyphTex) {
    const g = new THREE.Group();
    const shaftMat = new THREE.MeshStandardMaterial({ map: glyphTex, roughness: 0.82 });
    const lotusGreen = new THREE.MeshStandardMaterial({ color: 0x3f7a5a, roughness: 0.78 });
    const lotusRed   = new THREE.MeshStandardMaterial({ color: 0xb4532a, roughness: 0.82 });
    const waterTex = ProceduralTextures.lakeWater();
    waterTex.wrapS = THREE.RepeatWrapping;
    waterTex.wrapT = THREE.RepeatWrapping;
    waterTex.repeat.set(1.2, 3.0);

    const archSpan = 13.4; // 도로 양쪽 끝 바깥에 웅장하게 서는 기둥 위치

    // 좌우 웅장한 고대 이집트 연꽃 기둥 + 안쪽 아치 교각 (image_34d787 참고!)
    [-1, 1].forEach((side) => {
      const xCol = side * archSpan;
      const base = new THREE.Mesh(new THREE.BoxGeometry(4.4, 2.2, 4.4), stoneMat);
      base.position.set(xCol, 1.1, 0);
      base.castShadow = true;
      g.add(base);

      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.72, 11.2, 12), shaftMat);
      shaft.position.set(xCol, 7.6, 0);
      shaft.castShadow = true;
      g.add(shaft);

      // 연꽃 모양 주두 (초록·테라코타 컬러 띠 + 넓게 퍼진 연꽃 받침)
      const band1 = new THREE.Mesh(new THREE.CylinderGeometry(1.62, 1.52, 0.55, 12), lotusRed);
      band1.position.set(xCol, 12.6, 0);
      g.add(band1);
      const capital = new THREE.Mesh(new THREE.CylinderGeometry(2.55, 1.55, 1.95, 12), lotusGreen);
      capital.position.set(xCol, 13.75, 0);
      capital.castShadow = true;
      g.add(capital);
      const abacus = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.75, 4.6), trimMat);
      abacus.position.set(xCol, 15.05, 0);
      g.add(abacus);

      // 안쪽 조각 아치 기둥(Jamb)
      const jamb = new THREE.Mesh(new THREE.BoxGeometry(2.1, 11.2, 3.2), stoneMat);
      jamb.position.set(side * (archSpan - 2.65), 5.6, 0);
      jamb.castShadow = true;
      g.add(jamb);
    });

    // 상부 반원 아치 링 + 좌우 스팬드럴 석벽
    const archRing = new THREE.Mesh(
      new THREE.TorusGeometry(archSpan - 3.6, 1.15, 10, 24, Math.PI),
      trimMat
    );
    archRing.position.set(0, 6.2, 0);
    archRing.scale.set(1.0, 0.88, 1.35);
    archRing.castShadow = true;
    g.add(archRing);

    // 웅장한 상단 이집트 처마(엔타블러처 + 카베토 코니스)
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(archSpan * 2 + 5.2, 2.8, 4.6), stoneMat);
    lintel.position.set(0, 16.6, 0);
    lintel.castShadow = true;
    g.add(lintel);
    const cornice = new THREE.Mesh(new THREE.BoxGeometry(archSpan * 2 + 6.6, 1.15, 5.5), trimMat);
    cornice.position.set(0, 18.45, 0);
    g.add(cornice);

    // 앞·뒤 양면 중앙에 황금 날개 달린 태양 원반(Winged Sun-Disk) 장식!
    [-2.42, 2.42].forEach((zFace) => {
      const sunOrb = new THREE.Mesh(new THREE.SphereGeometry(1.05, 12, 10), goldMat);
      sunOrb.scale.set(1.0, 1.0, 0.45);
      sunOrb.position.set(0, 16.65, zFace);
      g.add(sunOrb);
      [-1, 1].forEach((side) => {
        const wing1 = new THREE.Mesh(new THREE.BoxGeometry(5.2, 1.15, 0.3), goldMat);
        wing1.position.set(side * 3.4, 16.75, zFace);
        wing1.rotation.z = side * 0.08;
        g.add(wing1);
        const wing2 = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.65, 0.32), lotusGreen);
        wing2.position.set(side * 3.1, 16.35, zFace + (zFace > 0 ? 0.05 : -0.05));
        wing2.rotation.z = side * 0.08;
        g.add(wing2);
      });
    });

    // 아치 상단 중앙 물 배출구
    const spout = new THREE.Mesh(new THREE.BoxGeometry(6.2, 1.1, 2.6), trimMat);
    spout.position.set(0, 14.8, 0);
    g.add(spout);

    // 도로 중앙에 일정 간격으로 쏟아지는 폭포수 기둥 + 바닥 물보라 + 예고 물줄기!
    const fallMat = new THREE.MeshStandardMaterial({
      map: waterTex,
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.45,
      transparent: true,
      opacity: 0.88,
      roughness: 0.1
    });
    const waterfallMesh = new THREE.Mesh(new THREE.CylinderGeometry(2.55, 2.85, 14.8, 14, 1, true), fallMat);
    waterfallMesh.position.set(0, 7.4, 0);
    waterfallMesh.visible = false;
    g.add(waterfallMesh);

    const splashMat = new THREE.MeshStandardMaterial({
      color: 0xe0f2fe,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.55,
      transparent: true,
      opacity: 0.85
    });
    const splashRing = new THREE.Mesh(new THREE.CylinderGeometry(3.8, 4.4, 0.45, 16), splashMat);
    splashRing.position.set(0, 0.35, 0);
    splashRing.visible = false;
    g.add(splashRing);

    const warnMat = new THREE.MeshStandardMaterial({
      color: 0x7dd3fc,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.7,
      transparent: true,
      opacity: 0.55
    });
    const warnPool = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.2, 0.18, 16), warnMat);
    warnPool.position.set(0, 0.25, 0);
    warnPool.visible = false;
    g.add(warnPool);

    return { group: g, waterfallMesh, splashRing, warnPool, waterTex };
  }


  function makeTutTombFrescoTexture() {
    const c = document.createElement('canvas');
    c.width = 1024;
    c.height = 512;
    const ctx = c.getContext('2d');

    // 1. 고대 투탕카멘 무덤 특유의 깊이 있는 묵직한 황금·황토 회벽 바탕 (단색 느낌 완전 제거!)
    const bgGrad = ctx.createLinearGradient(0, 0, 0, 512);
    bgGrad.addColorStop(0.0, '#7a541e');
    bgGrad.addColorStop(0.18, '#a67629');
    bgGrad.addColorStop(0.65, '#966823');
    bgGrad.addColorStop(1.0, '#5e3d14');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 1024, 512);

    // 회벽 석재 얼룩·풍화 질감 노이즈 레이어
    let seed = 4217;
    const rand = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
    for (let i = 0; i < 650; i++) {
      const rx = rand() * 1024, ry = rand() * 512;
      const rr = 4 + rand() * 26;
      ctx.fillStyle = rand() > 0.5 ? 'rgba(62, 37, 12, 0.11)' : 'rgba(232, 194, 104, 0.09)';
      ctx.beginPath();
      ctx.arc(rx, ry, rr, 0, Math.PI * 2);
      ctx.fill();
    }

    // 2. 상단 이집트 왕실 케케르(Kheker) 장식 띠 + 하단 사암 받침 띠
    ctx.fillStyle = '#3d240c';
    ctx.fillRect(0, 0, 1024, 34);
    for (let x = 8; x < 1024; x += 28) {
      ctx.fillStyle = x % 56 === 8 ? '#b91c1c' : '#1d4ed8';
      ctx.fillRect(x, 6, 14, 20);
      ctx.fillStyle = '#d9a441';
      ctx.fillRect(x + 14, 6, 6, 20);
    }
    ctx.fillStyle = '#6b4a1e';
    ctx.fillRect(0, 444, 1024, 68);
    ctx.strokeStyle = '#3b2109';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(0, 444); ctx.lineTo(1024, 444); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, 36); ctx.lineTo(1024, 36); ctx.stroke();

    // 3. 좌측 12칸(3x4) 신성한 개코원숭이 벽화 (image_355bca 좌측 벽면 재현!)
    for (let r = 0; r < 3; r++) {
      for (let col = 0; col < 3; col++) {
        const bx = 20 + col * 110;
        const by = 52 + r * 124;
        ctx.fillStyle = 'rgba(176, 128, 48, 0.45)';
        ctx.fillRect(bx, by, 102, 116);
        ctx.strokeStyle = '#3b2109';
        ctx.lineWidth = 3;
        ctx.strokeRect(bx, by, 102, 116);

        // 개코원숭이 정교한 측면 실루엣 (회청색 털 + 갈기 + 꼬리 + 황금 태양원반)
        ctx.fillStyle = '#3b4a54';
        ctx.beginPath();
        ctx.ellipse(bx + 44, by + 76, 20, 26, -0.1, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#52626d';
        ctx.beginPath();
        ctx.ellipse(bx + 42, by + 56, 17, 16, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#2d3748';
        ctx.beginPath();
        ctx.arc(bx + 54, by + 40, 11, 0, Math.PI * 2);
        ctx.fill();
        // 꼬리 & 주둥이
        ctx.strokeStyle = '#2d3748';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(bx + 26, by + 95); ctx.quadraticCurveTo(bx + 12, by + 76, bx + 20, by + 54);
        ctx.stroke();
        // 상형문자 열
        ctx.fillStyle = '#4a290c';
        ctx.font = 'bold 16px serif';
        ctx.textAlign = 'center';
        ctx.fillText('☥', bx + 84, by + 34);
        ctx.fillText('☀', bx + 84, by + 62);
        ctx.fillText('◈', bx + 84, by + 90);
      }
    }

    // 좌/우 구분 기둥 테두리
    ctx.fillStyle = '#3b2109';
    ctx.fillRect(360, 36, 8, 408);

    // 4. 우측 대형 벽화: 투탕카멘 파라오와 오시리스·아누비스·여신의 장례 행렬 (정교한 측면 인체 비례 + 주름 음영!)
    const drawEgyptianFigure = (fx, skinCol, kiltCol, crownType, isMummyOsiris) => {
      ctx.save();
      ctx.strokeStyle = '#2e1806';
      ctx.lineWidth = 3;

      // 상단 상형문자 카르투슈 열
      ctx.fillStyle = '#452408';
      ctx.font = 'bold 16px serif';
      ctx.textAlign = 'center';
      ctx.fillText('☥ ☀ ▲', fx, 62);
      ctx.fillText('◈ ❖ ☥', fx, 82);

      // 다리/치마 (오시리스 미라 흰 붕대 의복 vs 걸어가는 이집트 신/파라오)
      if (isMummyOsiris) {
        const mGrad = ctx.createLinearGradient(fx - 26, 200, fx + 26, 435);
        mGrad.addColorStop(0, '#e8dec8');
        mGrad.addColorStop(0.5, '#cbbba0');
        mGrad.addColorStop(1, '#9e8b6e');
        ctx.fillStyle = mGrad;
        ctx.beginPath();
        ctx.moveTo(fx - 24, 195); ctx.lineTo(fx + 24, 195);
        ctx.lineTo(fx + 20, 436); ctx.lineTo(fx - 26, 436); ctx.closePath();
        ctx.fill(); ctx.stroke();
        // 붕대 격자 음영선
        ctx.strokeStyle = 'rgba(70,40,12,0.35)';
        ctx.lineWidth = 2;
        for (let y = 225; y < 430; y += 22) {
          ctx.beginPath(); ctx.moveTo(fx - 22, y); ctx.lineTo(fx + 20, y + 6); ctx.stroke();
        }
      } else {
        // 걸어가는 양다리 (피부 음영)
        ctx.fillStyle = skinCol;
        ctx.beginPath();
        ctx.moveTo(fx - 8, 310); ctx.lineTo(fx - 30, 436); ctx.lineTo(fx - 12, 436); ctx.lineTo(fx + 4, 320); ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(fx + 2, 310); ctx.lineTo(fx + 22, 436); ctx.lineTo(fx + 6, 436); ctx.lineTo(fx - 6, 320); ctx.closePath();
        ctx.fill(); ctx.stroke();

        // 주름진 고대 이집트 킬트(치마) + 허리띠
        const kGrad = ctx.createLinearGradient(fx - 28, 255, fx + 28, 345);
        kGrad.addColorStop(0, kiltCol);
        kGrad.addColorStop(1, '#9e8b6e');
        ctx.fillStyle = kGrad;
        ctx.beginPath();
        ctx.moveTo(fx - 20, 256); ctx.lineTo(fx + 22, 256);
        ctx.lineTo(fx + 30, 348); ctx.lineTo(fx - 28, 348); ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#b45309';
        ctx.fillRect(fx - 21, 250, 43, 12);
        ctx.strokeRect(fx - 21, 250, 43, 12);
      }

      // 역삼각형 상체 + 양팔
      ctx.strokeStyle = '#2e1806';
      ctx.lineWidth = 3;
      ctx.fillStyle = skinCol;
      ctx.beginPath();
      ctx.moveTo(fx - 28, 178); ctx.lineTo(fx + 28, 178);
      ctx.lineTo(fx + 18, 252); ctx.lineTo(fx - 18, 252); ctx.closePath();
      ctx.fill(); ctx.stroke();

      // 앞으로 뻗은 팔 & 지팡이(와스 홀) / 앙크
      ctx.beginPath();
      ctx.moveTo(fx - 26, 188); ctx.lineTo(fx - 46, 245); ctx.lineTo(fx - 34, 252); ctx.lineTo(fx - 16, 200); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#3b2109';
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(fx - 46, 162); ctx.lineTo(fx - 46, 436); ctx.stroke();

      // 화려한 우세크 황금·청금석·터키석 보석 목걸이 (3단 반원!)
      [26, 20, 14].forEach((rad, ri) => {
        ctx.fillStyle = ri === 0 ? '#1e3a8a' : (ri === 1 ? '#0f766e' : '#d9a441');
        ctx.beginPath();
        ctx.arc(fx, 178, rad, 0, Math.PI);
        ctx.fill();
        ctx.strokeStyle = '#2e1806';
        ctx.lineWidth = 2;
        ctx.stroke();
      });

      // 측면 얼굴 + 콜 아이라인 눈
      ctx.fillStyle = skinCol;
      ctx.beginPath();
      ctx.ellipse(fx - 2, 142, 18, 22, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath(); ctx.ellipse(fx - 10, 138, 6, 3.5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath(); ctx.arc(fx - 11, 138, 2.4, 0, Math.PI * 2); ctx.fill();

      // 왕관 / 네메스 / 가발
      if (crownType === 'atef') {
        ctx.fillStyle = '#e5dcc5';
        ctx.beginPath();
        ctx.moveTo(fx - 16, 128); ctx.lineTo(fx + 2, 74); ctx.lineTo(fx + 22, 128); ctx.closePath();
        ctx.fill(); ctx.stroke();
      } else if (crownType === 'nemes') {
        ctx.fillStyle = '#1e3a8a';
        ctx.beginPath();
        ctx.arc(fx + 2, 134, 22, Math.PI * 0.9, Math.PI * 2.15);
        ctx.lineTo(fx + 26, 174); ctx.lineTo(fx + 10, 174); ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#facc15';
        ctx.fillRect(fx - 16, 120, 34, 5);
      } else {
        ctx.fillStyle = '#1e293b';
        ctx.beginPath();
        ctx.arc(fx + 3, 136, 22, Math.PI * 0.85, Math.PI * 2.2);
        ctx.lineTo(fx + 24, 176); ctx.lineTo(fx + 8, 176); ctx.closePath();
        ctx.fill(); ctx.stroke();
      }
      ctx.restore();
    };

    drawEgyptianFigure(448, '#853c1b', '#e7dec8', 'atef', false);
    drawEgyptianFigure(578, '#9a4722', '#b91c1c', 'wig', false);
    drawEgyptianFigure(710, '#853c1b', '#e7dec8', 'nemes', false);
    drawEgyptianFigure(845, '#7c3416', '#e7dec8', 'nemes', false);
    drawEgyptianFigure(962, '#3d2210', '#e7dec8', 'atef', true);

    // 전체에 은은한 고대 벽화 에이징(어두운 가장자리 비네팅)
    const vig = ctx.createRadialGradient(512, 256, 220, 512, 256, 620);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(42,22,6,0.34)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, 1024, 512);

    const tex = new THREE.CanvasTexture(c);
    return tex;
  }

  function buildTutankhamunChamber(goldMat) {
    const g = new THREE.Group();
    const frescoTex = makeTutTombFrescoTexture();
    const wallMat = new THREE.MeshStandardMaterial({ map: frescoTex, roughness: 0.86 });
    const floorTex = ProceduralTextures.sandstoneBrick();
    floorTex.wrapS = THREE.RepeatWrapping;
    floorTex.wrapT = THREE.RepeatWrapping;
    floorTex.repeat.set(3, 3);
    const floorMat = new THREE.MeshStandardMaterial({
      map: floorTex,
      color: 0xd9a441,
      roughness: 0.62,
      metalness: 0.32
    });
    const stripMat = new THREE.MeshStandardMaterial({ color: 0xfde68a, emissive: 0xd97706, emissiveIntensity: 0.85 });
    const darkWood = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.65 });
    const lapisMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, metalness: 0.4, roughness: 0.3 });
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0.26,
      roughness: 0.08,
      metalness: 0.2
    });

    // 황금 벽돌 바닥 (흰색 대신 묵직한 황금 사암 벽돌 타일!)
    const floor = new THREE.Mesh(new THREE.BoxGeometry(18.5, 0.3, 20.2), floorMat);
    floor.position.set(9.0, 0.12, 0);
    floor.receiveShadow = true;
    g.add(floor);

    // 3면 벽화 (안쪽 뒷벽 + 앞/뒤 측면 벽)
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(0.6, 15.6, 20.0), wallMat);
    backWall.position.set(17.7, 7.8, 0);
    g.add(backWall);

    [-10.0, 10.0].forEach((zw) => {
      const sideWall = new THREE.Mesh(new THREE.BoxGeometry(18.0, 15.6, 0.6), wallMat);
      sideWall.position.set(9.0, 7.8, zw);
      g.add(sideWall);
      const stripS = new THREE.Mesh(new THREE.BoxGeometry(17.0, 0.28, 0.32), stripMat);
      stripS.position.set(9.0, 0.4, zw * 0.96);
      g.add(stripS);
    });
    const stripB = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.28, 19.2), stripMat);
    stripB.position.set(17.2, 0.4, 0);
    g.add(stripB);

    // 은은한 박물관 스타일 따뜻한 황금빛 실내 조명 (바닥이 하얗게 날아가지 않게 적정 강도!)
    const chamberLight = new THREE.PointLight(0xffcf6e, 1.05, 32);
    chamberLight.position.set(9.5, 11.5, 0);
    g.add(chamberLight);

    // 중앙 투탕카멘 유리 진열 석관 & 황금 파라오 미라 관!
    const tomb = new THREE.Group();
    tomb.position.set(9.8, 0.25, 0);

    const plinth = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.65, 9.6), darkWood);
    plinth.position.y = 0.32;
    tomb.add(plinth);
    const coffinBase = new THREE.Mesh(new THREE.BoxGeometry(4.6, 2.2, 8.4), darkWood);
    coffinBase.position.y = 1.65;
    coffinBase.castShadow = true;
    tomb.add(coffinBase);
    const goldRim = new THREE.Mesh(new THREE.BoxGeometry(4.85, 0.26, 8.65), goldMat);
    goldRim.position.y = 2.75;
    tomb.add(goldRim);

    const mummyBody = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.72, 5.4, 10), goldMat);
    mummyBody.rotation.x = Math.PI / 2;
    mummyBody.position.set(0, 2.85, 0.4);
    tomb.add(mummyBody);
    const maskHead = new THREE.Mesh(new THREE.SphereGeometry(0.92, 10, 10), goldMat);
    maskHead.scale.set(0.95, 0.8, 1.15);
    maskHead.position.set(0, 3.1, -2.5);
    tomb.add(maskHead);
    [-0.92, 0.92].forEach((nx) => {
      const nemes = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.65, 1.85), lapisMat);
      nemes.position.set(nx, 2.95, -2.25);
      tomb.add(nemes);
    });
    const glassCase = new THREE.Mesh(new THREE.BoxGeometry(4.5, 1.65, 8.2), glassMat);
    glassCase.position.y = 3.55;
    tomb.add(glassCase);

    g.add(tomb);
    return g;
  }

  class EgyptDesertTrack {
    constructor(config, registry) {
      this.config = config;
      this.registry = registry;
      this.math = new TrackMath(config, 420);
      this.group = new THREE.Group();
      this.oasisTex = null;
      this.oasisPools = [];
      this.sandstormParticles = null;
      this.stormTiers = [];
      this.mummyList = [];
      this.camelList = [];
      this.spectators = [];
      this.flames = [];
      this.boats = [];
      this.treasureSparkles = [];
      this.genieRef = null;
      this.jasmineRef = null;
      this.aladdinRef = null;
      this.elephants = [];
      this.eagles = [];
      this.fountainTex = null;
      this.altSamples = [];
      this.solidObstacles = [];
      this.solidBoxes = [];
      this.archWaterfall = null;
      this.archWaterfallActive = false;
      this.corridorRanges = [];
      this.canyonGapRange = [0.262, 0.285];
      this.build();
    }

    buildGuardrailSpan(tStart, tEnd, trimMat, goldMat) {
      this.corridorRanges.push({ tStart, tEnd, maxLateral: this.math.roadWidth * 0.5 + 0.45 });
      const steps = 22;
      const halfW = this.math.roadWidth * 0.5 + 0.85;
      for (let side of [-1, 1]) {
        const pts = [];
        for (let i = 0; i <= steps; i++) {
          const t = tStart + ((tEnd - tStart) * i) / steps;
          const f = this.math.getFrameAt(t);
          pts.push(f.pos.clone().addScaledVector(f.right, side * halfW));
        }
        for (let i = 0; i < steps; i++) {
          const pA = pts[i], pB = pts[i + 1];
          const len = pA.distanceTo(pB) + 0.2;
          const mid = pA.clone().add(pB).multiplyScalar(0.5);
          const yaw = Math.atan2(pB.x - pA.x, pB.z - pA.z);
          const rail = new THREE.Mesh(new THREE.BoxGeometry(0.75, 1.5, len), trimMat);
          rail.position.set(mid.x, mid.y + 0.75, mid.z);
          rail.rotation.y = yaw;
          rail.castShadow = true;
          this.group.add(rail);
          const goldBar = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.26, len), goldMat);
          goldBar.position.set(mid.x, mid.y + 1.62, mid.z);
          goldBar.rotation.y = yaw;
          this.group.add(goldBar);
        }
      }
    }


    buildOasisStoneBridge(tStart, tEnd, stoneMat, trimMat, goldMat) {
      const steps = 20;
      const halfW = this.math.roadWidth * 0.5 + 1.05;
      for (let side of [-1, 1]) {
        const pts = [];
        for (let i = 0; i <= steps; i++) {
          const t = tStart + ((tEnd - tStart) * i) / steps;
          const f = this.math.getFrameAt(t);
          pts.push(f.pos.clone().addScaledVector(f.right, side * halfW));
        }
        for (let i = 0; i < steps; i++) {
          const pA = pts[i], pB = pts[i + 1];
          const len = pA.distanceTo(pB) + 0.25;
          const mid = pA.clone().add(pB).multiplyScalar(0.5);
          const yaw = Math.atan2(pB.x - pA.x, pB.z - pA.z);

          // 돌다리 측면 석재 받침대(물속까지 이어지는 아치 교각 벽)
          const pierWall = new THREE.Mesh(new THREE.BoxGeometry(1.35, 2.2, len), stoneMat);
          pierWall.position.set(mid.x, -0.45, mid.z);
          pierWall.rotation.y = yaw;
          pierWall.receiveShadow = true;
          this.group.add(pierWall);

          // 낮은 사암 돌난간
          const parapet = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.15, len), trimMat);
          parapet.position.set(mid.x, 0.72, mid.z);
          parapet.rotation.y = yaw;
          parapet.castShadow = true;
          this.group.add(parapet);

          // 4구간마다 고대 이집트 연꽃 석주 + 황금 횃불 등불
          if (i % 4 === 0 || i === steps - 1) {
            const pillar = new THREE.Mesh(new THREE.BoxGeometry(1.55, 3.2, 1.55), stoneMat);
            pillar.position.set(pA.x, 1.2, pA.z);
            pillar.rotation.y = yaw;
            pillar.castShadow = true;
            this.group.add(pillar);

            const cap = new THREE.Mesh(new THREE.ConeGeometry(1.15, 0.95, 4), goldMat);
            cap.position.set(pA.x, 3.25, pA.z);
            cap.rotation.y = yaw + Math.PI / 4;
            this.group.add(cap);

            // 물속으로 뻗은 굵은 돌기둥 교각
            const waterPier = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.6, 2.6, 8), trimMat);
            waterPier.position.set(pA.x, -1.1, pA.z);
            this.group.add(waterPier);
          }
        }
      }
    }

    addSolidBox(cx, cz, halfW, halfD, yaw = 0) {
      this.solidBoxes.push({
        cx,
        cz,
        halfW,
        halfD,
        cosY: Math.cos(yaw),
        sinY: Math.sin(yaw)
      });
    }

    placePalm(x, z, scale = 1.1, rotY = 0) {
      if (this.isNearAnyRoad(x, z, 3.8)) return;
      if (x > -162 && x < -92 && z > -130 && z < -48) return;
      const p = buildPalmTree(scale);
      p.position.set(x, 0, z);
      p.rotation.y = rotY;
      this.group.add(p);
      // 야자수 줄기 충돌 등록 (카트 통과 불가!)
      this.solidObstacles.push({ pos: new THREE.Vector3(x, 0, z), radius: 1.45, type: 'wall' });
    }

    build() {
      const stoneMat = new THREE.MeshStandardMaterial({
        map: ProceduralTextures.sandstoneBrick(),
        color: 0xe6c280,
        roughness: 0.84
      });
      const trimMat = new THREE.MeshStandardMaterial({ color: 0xb88446, roughness: 0.9 });
      const goldMat = new THREE.MeshStandardMaterial({
        color: 0xfacc15,
        emissive: 0xb45309,
        emissiveIntensity: 0.28,
        metalness: 0.75,
        roughness: 0.22
      });

      // 0. [노을 지는 사막 하늘 그라데이션 돔 + 대기 산란 석양 태양 통합 셰이더!]
      this.group.add(buildSunsetSkyDome());

      // 1. 광활한 황금 사막 지면 & 원경 피라미드 5개
      const ground = new THREE.Mesh(
        new THREE.PlaneGeometry(1400, 1400),
        new THREE.MeshStandardMaterial({ map: ProceduralTextures.desertSand(), roughness: 0.94 })
      );
      ground.rotation.x = -Math.PI / 2;
      ground.position.y = -0.35;
      ground.receiveShadow = true;
      this.group.add(ground);

      [
        [-280, -340, 88, 72],
        [  40, -390, 115, 92],
        [ 320, -290, 96, 78],
        [ 370,  160, 82, 66],
        [-310,  250, 90, 74]
      ].forEach(([px, pz, rad, h]) => {
        const pyr = new THREE.Mesh(new THREE.ConeGeometry(rad, h, 4), stoneMat);
        pyr.rotation.y = Math.PI / 4;
        pyr.position.set(px, h * 0.5 - 0.5, pz);
        this.group.add(pyr);
        const tip = new THREE.Mesh(new THREE.ConeGeometry(rad * 0.14, h * 0.14, 4), goldMat);
        tip.rotation.y = Math.PI / 4;
        tip.position.set(px, h - h * 0.07 - 0.4, pz);
        this.group.add(tip);
      });

      // 2. 4차선 고대 사암 도로 (슈퍼 점프대 뒤 끊긴 절벽 gapRange 적용) + 출발 게이트
      const road = this.math.buildRoadMesh(ProceduralTextures.desertRoad(), {
        roughness: 0.78,
        yOffset: 0.14,
        gapRange: this.canyonGapRange
      });
      this.group.add(road);
      this.group.add(this.math.buildRoadBankMesh(0x9a6432, 10.5, this.canyonGapRange));
      this.group.add(this.math.buildStartGate(0xf59e0b));

      // 끊긴 절벽 협곡 연출
      const fGap = this.math.getFrameAt((this.canyonGapRange[0] + this.canyonGapRange[1]) * 0.5);
      const canyonDark = new THREE.Mesh(
        new THREE.BoxGeometry(34, 1.2, 26),
        new THREE.MeshStandardMaterial({ color: 0x3b1d0b, roughness: 0.98 })
      );
      canyonDark.position.set(fGap.pos.x, -0.32, fGap.pos.z);
      canyonDark.rotation.y = Math.atan2(fGap.tangent.x, fGap.tangent.z);
      this.group.add(canyonDark);

      [this.canyonGapRange[0], this.canyonGapRange[1]].forEach((gt) => {
        const fg = this.math.getFrameAt(gt);
        const cliffFace = new THREE.Mesh(
          new THREE.BoxGeometry(this.math.roadWidth + 4, fg.pos.y + 1.5, 2.2),
          new THREE.MeshStandardMaterial({ color: 0x854d27, roughness: 0.92, flatShading: true })
        );
        cliffFace.position.set(fg.pos.x, (fg.pos.y + 1.5) * 0.5 - 0.5, fg.pos.z);
        cliffFace.rotation.y = Math.atan2(fg.tangent.x, fg.tangent.z);
        this.group.add(cliffFace);
      });

      // 2-B. 오르막 언덕길(t=0.16~0.258) AND 착지 후 내리막 언덕길(t=0.286~0.372) 양쪽 가드레일 설치!
      this.buildGuardrailSpan(0.16,  0.258, trimMat, goldMat);
      this.buildGuardrailSpan(0.286, 0.372, trimMat, goldMat);

      // 2-C. 오아시스 출구 -> 스핑크스 위쪽 우회 갈림길 도로
      const altCtrlPts = [
        new THREE.Vector3(114, 0,  56),
        new THREE.Vector3( 72, 0,  40),
        new THREE.Vector3( 18, 0,  24),
        new THREE.Vector3(-34, 0,  42),
        new THREE.Vector3(-48, 0,  86),
        new THREE.Vector3(-48, 0, 126)
      ];
      const altCurve = new THREE.CatmullRomCurve3(altCtrlPts, false, 'catmullrom', 0.5);
      const altSegs = 64;
      const altHalfW = 9.2;
      const aPos = [], aUv = [], aIdx = [];
      for (let i = 0; i <= altSegs; i++) {
        const u = i / altSegs;
        const pt = altCurve.getPointAt(u);
        const tan = altCurve.getTangentAt(u).normalize();
        const rgt = new THREE.Vector3(-tan.z, 0, tan.x).normalize();
        this.altSamples.push(pt);
        const lp = pt.clone().addScaledVector(rgt, -altHalfW);
        const rp = pt.clone().addScaledVector(rgt,  altHalfW);
        aPos.push(lp.x, 0.16, lp.z, rp.x, 0.16, rp.z);
        aUv.push(0, u * 0.4, 1, u * 0.4);
      }
      for (let i = 0; i < altSegs; i++) {
        const a = i * 2, b = a + 1, c = a + 2, d = a + 3;
        aIdx.push(a, b, c, b, d, c);
      }
      const altGeo = new THREE.BufferGeometry();
      altGeo.setAttribute('position', new THREE.Float32BufferAttribute(aPos, 3));
      altGeo.setAttribute('uv', new THREE.Float32BufferAttribute(aUv, 2));
      altGeo.setIndex(aIdx);
      altGeo.computeVertexNormals();
      const altRoadMesh = new THREE.Mesh(
        altGeo,
        new THREE.MeshStandardMaterial({ map: ProceduralTextures.desertRoad(), roughness: 0.78, side: THREE.DoubleSide })
      );
      altRoadMesh.receiveShadow = true;
      this.group.add(altRoadMesh);

      // 3. 거대 피라미드 터널 (t = 0.085 ~ 0.155) + 왼쪽 벽에 파서 만든 투탕카멘의 방 + 외벽/내벽 정밀 OBB 충돌!
      const pStart = 0.085, pEnd = 0.155;
      const fPyr = this.math.getFrameAt((pStart + pEnd) * 0.5);
      const pyrYaw = Math.atan2(fPyr.tangent.x, fPyr.tangent.z);
      const pyrGroup = new THREE.Group();
      pyrGroup.position.set(fPyr.pos.x, 0, fPyr.pos.z);
      pyrGroup.rotation.y = pyrYaw;

      const halfRoad = this.math.roadWidth * 0.5 + 2.0;
      const addPyrBox = (lx, lz, w, d) => {
        const cosY = Math.cos(pyrYaw), sinY = Math.sin(pyrYaw);
        const wx = fPyr.pos.x + lx * cosY + lz * sinY;
        const wz = fPyr.pos.z - lx * sinY + lz * cosY;
        this.addSolidBox(wx, wz, w * 0.5, d * 0.5, pyrYaw);
      };

      // 오른쪽 터널 벽 (local x = -(halfRoad + 11)): 완전 밀폐 + 정밀 OBB (외부/내부 모두 통과 불가!)
      const rightFlank = new THREE.Mesh(new THREE.BoxGeometry(22, 16, 48), stoneMat);
      rightFlank.position.set(-(halfRoad + 11), 8, 0);
      rightFlank.castShadow = true;
      pyrGroup.add(rightFlank);
      addPyrBox(-(halfRoad + 11), 0, 22, 48);

      // 왼쪽 터널 벽 (local x = +(halfRoad + 11)): 가운데(z=-10..+10)를 파서 투탕카멘의 방으로 개방!
      [-17, 17].forEach((zBlk) => {
        const segFlank = new THREE.Mesh(new THREE.BoxGeometry(22, 16, 14), stoneMat);
        segFlank.position.set(halfRoad + 11, 8, zBlk);
        segFlank.castShadow = true;
        pyrGroup.add(segFlank);
        addPyrBox(halfRoad + 11, zBlk, 22, 14);
      });
      // 투탕카멘의 방 뒤쪽 외벽 (카트가 방 뒤로 빠져나가지 않도록 밀폐!)
      const chamberBackOuter = new THREE.Mesh(new THREE.BoxGeometry(4.2, 16, 20), stoneMat);
      chamberBackOuter.position.set(halfRoad + 19.9, 8, 0);
      chamberBackOuter.castShadow = true;
      pyrGroup.add(chamberBackOuter);
      addPyrBox(halfRoad + 19.9, 0, 4.2, 20);

      // 투탕카멘의 방 내부 벽화 + 유리 석관 & 황금 파라오 미라!
      const tutChamber = buildTutankhamunChamber(goldMat);
      tutChamber.position.set(halfRoad, 0, 0);
      pyrGroup.add(tutChamber);
      // 투탕카멘 석관 자체 충돌 (방 안으로 들어가 석관 주위를 둘러볼 수 있음!)
      addPyrBox(halfRoad + 9.8, 0, 5.6, 9.6);

      // 터널 입출구 횃불 화로 4개
      [-1, 1].forEach((side) => {
        [-22, 22].forEach((zOff) => {
          const br = buildBrazier();
          br.group.position.set(side * (halfRoad + 2.2), 0, zOff);
          pyrGroup.add(br.group);
          this.flames.push(br.flame);
        });
      });

      const lintel = new THREE.Mesh(new THREE.BoxGeometry(halfRoad * 2 + 44, 5, 48), stoneMat);
      lintel.position.set(0, 17.5, 0);
      pyrGroup.add(lintel);
      const pyrTop = new THREE.Mesh(new THREE.ConeGeometry(44, 36, 4), stoneMat);
      pyrTop.rotation.y = Math.PI / 4;
      pyrTop.position.set(0, 37.5, 0);
      pyrTop.castShadow = true;
      pyrGroup.add(pyrTop);
      const capGold = new THREE.Mesh(new THREE.ConeGeometry(7.0, 5.6, 4), goldMat);
      capGold.rotation.y = Math.PI / 4;
      capGold.position.set(0, 54.6, 0);
      pyrGroup.add(capGold);
      this.group.add(pyrGroup);

      // 4. [층층이 나누어 회전하는 다층 모래 폭풍 토네이도!]
      const fStorm = this.math.getFrameAt(0.35);
      const vortexCenters = [
        { x: fStorm.pos.x - 10, z: fStorm.pos.z - 6, scale: 1.0 },
        { x: fStorm.pos.x + 14, z: fStorm.pos.z + 9, scale: 0.82 }
      ];
      vortexCenters.forEach((vc, vi) => {
        for (let tier = 0; tier < 6; tier++) {
          const rBot = (3.8 + tier * 2.5) * vc.scale;
          const rTop = (5.8 + tier * 2.9) * vc.scale;
          const hTier = 4.2 * vc.scale;
          const mat = new THREE.MeshStandardMaterial({
            color: tier % 2 === 0 ? 0xd9a05b : 0xe8bd7d,
            transparent: true,
            opacity: 0.42 - tier * 0.04,
            side: THREE.DoubleSide,
            depthWrite: false
          });
          const ring = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, hTier, 14, 1, true), mat);
          ring.position.set(vc.x, 2.2 + tier * 4.1 * vc.scale, vc.z);
          this.group.add(ring);
          this.stormTiers.push({
            mesh: ring,
            cx: vc.x,
            cz: vc.z,
            tier,
            speed: (tier % 2 === 0 ? 1 : -1) * (2.8 + tier * 0.65 + vi * 0.5),
            wobbleAmp: (0.4 + tier * 0.45) * vc.scale
          });
        }
      });

      const dustCount = 460;
      const dustArr = new Float32Array(dustCount * 3);
      for (let i = 0; i < dustCount; i++) {
        const ang = Math.random() * Math.PI * 2;
        const rad = 4 + Math.random() * 34;
        dustArr[i * 3] = fStorm.pos.x + Math.cos(ang) * rad;
        dustArr[i * 3 + 1] = 0.5 + Math.random() * 22;
        dustArr[i * 3 + 2] = fStorm.pos.z + Math.sin(ang) * rad;
      }
      const dustGeo = new THREE.BufferGeometry();
      dustGeo.setAttribute('position', new THREE.BufferAttribute(dustArr, 3));
      this.sandstormParticles = new THREE.Points(
        dustGeo,
        new THREE.PointsMaterial({ color: 0xfde68a, size: 1.45, transparent: true, opacity: 0.8 })
      );
      this.sandstormCenter = fStorm.pos.clone();
      this.group.add(this.sandstormParticles);

      const duneMat = new THREE.MeshStandardMaterial({ color: 0xdca958, roughness: 0.94, flatShading: true });
      [[38, -108, 26, 9], [66, -88, 22, 8], [16, -120, 20, 7]].forEach(([dx, dz, dr, dh]) => {
        if (!this.isNearAnyRoad(dx, dz, dr * 0.65)) {
          const dune = new THREE.Mesh(new THREE.SphereGeometry(dr, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), duneMat);
          dune.scale.set(1.2, dh / dr, 0.85);
          dune.position.set(dx, -0.3, dz);
          this.group.add(dune);
          // 모래 언덕 카트 통과 차단 (타원형 모래 언덕 크기에 맞춘 정밀 OBB + 중심 원형 충돌!)
          this.addSolidBox(dx, dz, dr * 1.04, dr * 0.72, 0);
        }
      });

      // 5. [양쪽을 하나로 연결한 초대형 자연 오아시스 + 오아시스 관통 돌다리 + 고대 이집트 물가 마을·선착장·범선·모래섬!]
      this.oasisTex = ProceduralTextures.lakeWater();
      const oasisWaterMat = new THREE.MeshStandardMaterial({
        map: this.oasisTex,
        color: 0x38bdf8,
        emissive: 0x0d9488,
        emissiveIntensity: 0.22,
        roughness: 0.1,
        metalness: 0.3,
        transparent: true,
        opacity: 0.92
      });
      const oasisGrassMat = new THREE.MeshStandardMaterial({ color: 0x4ade80, roughness: 0.88 });
      const oasisBankMat  = new THREE.MeshStandardMaterial({ color: 0xd9b37c, roughness: 0.92 });

      // 좌측·중앙(도로 하부 연결)·우측을 하나의 거대한 굴곡 오아시스로 통합!
      const organicOasisLobes = [
        // 안쪽(좌측) 굴곡 오아시스
        { x:  86, z: -42, rx: 24, rz: 20 },
        { x: 102, z: -18, rx: 27, rz: 27 },
        { x:  86, z:   5, rx: 21, rz: 18 },
        // 두 오아시스를 하나로 잇는 중앙 수로 (이 위로 돌다리가 관통!)
        { x: 146, z: -34, rx: 44, rz: 22 },
        { x: 152, z: -10, rx: 46, rz: 25 },
        { x: 146, z:  12, rx: 38, rz: 18 },
        // 바깥쪽(우측) 대형 굴곡 오아시스
        { x: 196, z: -54, rx: 28, rz: 24 },
        { x: 214, z: -18, rx: 36, rz: 30 },
        { x: 196, z:  18, rx: 30, rz: 25 },
        { x: 234, z:  -4, rx: 24, rz: 22 }
      ];
      // 1단계: 외곽 잔디/모래 호안 테두리 먼저 배치 (중앙 수로 물 위를 가리지 않도록 y=-0.27)
      organicOasisLobes.forEach((lb) => {
        this.oasisPools.push(lb);
        const bankRim = new THREE.Mesh(new THREE.CylinderGeometry(1.22, 1.26, 0.18, 22), oasisGrassMat);
        bankRim.position.set(lb.x, -0.27, lb.z);
        bankRim.scale.set(lb.rx, 1, lb.rz);
        this.group.add(bankRim);
      });
      // 2단계: 하나로 이어진 푸른 오아시스 수면 (y=-0.14)
      organicOasisLobes.forEach((lb) => {
        const water = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.24, 22), oasisWaterMat);
        water.position.set(lb.x, -0.14, lb.z);
        water.scale.set(lb.rx, 1, lb.rz);
        this.group.add(water);
      });

      // 오아시스를 관통하는 고대 이집트 사암 돌다리 (t = 0.485 ~ 0.578)
      this.buildOasisStoneBridge(0.485, 0.578, stoneMat, trimMat, goldMat);

      // 돌다리 끝 지점(t = 0.578)에 웅장한 이집트풍 아치 문 + 주기적 중앙 폭포수 기믹!
      const fArch = this.math.getFrameAt(0.578);
      const archYaw = Math.atan2(fArch.tangent.x, fArch.tangent.z);
      const archGlyphTex = makeHieroglyphTexture();
      const archBuilt = buildEgyptianWaterfallArch(stoneMat, trimMat, goldMat, archGlyphTex);
      archBuilt.group.position.set(fArch.pos.x, fArch.pos.y, fArch.pos.z);
      archBuilt.group.rotation.y = archYaw;
      this.group.add(archBuilt.group);
      this.archWaterfall = { ...archBuilt, center: fArch.pos.clone() };
      // 아치 좌우 기둥만 충돌 등록 (가운데 도로는 활짝 열림!)
      [-1, 1].forEach((side) => {
        const colPos = fArch.pos.clone().addScaledVector(fArch.right, side * 12.6);
        this.solidObstacles.push({ pos: colPos, radius: 2.6, type: 'wall' });
      });

      // 오아시스 중앙 작은 모래섬 (참고 이미지처럼 농작물/수풀이 자라는 작은 섬!)
      const islet = new THREE.Mesh(new THREE.CylinderGeometry(11.5, 13.5, 0.75, 10), oasisBankMat);
      islet.scale.set(1.2, 1, 0.82);
      islet.position.set(214, 0.12, -16);
      islet.receiveShadow = true;
      this.group.add(islet);
      const bushMat = new THREE.MeshStandardMaterial({ color: 0x2e7d32, roughness: 0.85, flatShading: true });
      for (let r = -1; r <= 1; r++) {
        for (let c = -2; c <= 2; c++) {
          const crop = new THREE.Mesh(new THREE.SphereGeometry(0.95, 6, 5), bushMat);
          crop.scale.set(1.2, 0.65, 1.0);
          crop.position.set(214 + c * 3.1, 0.62, -16 + r * 3.2);
          this.group.add(crop);
        }
      }

      // 돌 선착장(부두) 2곳 (안쪽 오아시스 호안 & 바깥쪽 마을 앞)
      [
        [106, -42, 14, 6.5, 0.35],
        [232, 22, 13, 6.0, -0.55]
      ].forEach(([dx, dz, dw, dd, ry]) => {
        const dock = new THREE.Mesh(new THREE.BoxGeometry(dw, 1.35, dd), stoneMat);
        dock.position.set(dx, 0.22, dz);
        dock.rotation.y = ry;
        dock.castShadow = true;
        dock.receiveShadow = true;
        this.group.add(dock);
        const step = new THREE.Mesh(new THREE.BoxGeometry(dw * 0.6, 0.75, dd + 2.8), trimMat);
        step.position.set(dx, 0.05, dz);
        step.rotation.y = ry;
        this.group.add(step);
      });

      // 오아시스 물 위를 유유히 떠다니는 고대 이집트 범선(펠루카) 3척!
      [
        [98, -26, 1.15, 0.6],
        [192, -36, 1.25, -0.9],
        [204, 14, 1.1, 2.2]
      ].forEach(([bx, bz, bsc, bry], i) => {
        const boat = buildFeluccaBoat(bsc);
        boat.position.set(bx, 0.0, bz);
        boat.rotation.y = bry;
        this.group.add(boat);
        this.boats.push({ mesh: boat, baseY: 0.0, phase: i * 1.7 });
      });

      // 참고 이미지 스타일의 고대 이집트 흙벽돌 오아시스 마을 (우측 호안 따라 배치)
      const villageSpecs = [
        [258, -42, 11, 6.5, 9,  0x9d174d, 0.2],
        [266, -24, 10, 8.2, 10, 0xb45309, -0.15],
        [264,  -6, 12, 6.0, 9,  0x7c2d12, 0.1],
        [258,  14, 11, 7.5, 10, 0x991b1b, -0.25],
        [244,  34, 10, 6.2, 9,  0x854d0e, 0.4],
        [224,  48, 12, 7.8, 9,  0x9d174d, 0.15],
        [202,  54, 10, 5.8, 8,  0xb45309, -0.2],
        [278, -14, 11, 9.2, 11, 0x7c2d12, 0.05]
      ];
      villageSpecs.forEach(([hx, hz, hw, hh, hd, rugCol, ry]) => {
        const house = buildEgyptianMudHouse(hw, hh, hd, rugCol);
        house.position.set(hx, -0.1, hz);
        house.rotation.y = ry;
        this.group.add(house);
        this.solidObstacles.push({ pos: new THREE.Vector3(hx, 0, hz), radius: Math.max(hw, hd) * 0.55, type: 'wall' });
      });

      // 오아시스 주변 자연스럽고 불규칙하게 군락을 이룬 야자수들 (물 위/도로 위 제외!)
      const oasisPalmCoords = [
        // 안쪽 오아시스 주변
        [62, -48, 1.2], [68, -62, 1.0], [92, -66, 1.3], [116, -58, 1.1],
        [64, -22, 1.35], [60, -6, 1.05], [66, 14, 1.25], [88, 28, 1.15],
        [106, 26, 1.0], [78, -66, 0.95], [58, -36, 1.1],
        // 바깥쪽 오아시스 & 마을 주변
        [174, -78, 1.3], [198, -86, 1.15], [226, -74, 1.4], [248, -56, 1.2],
        [252, -32, 1.3], [250, 26, 1.15], [234, 42, 1.3], [212, 46, 1.15],
        [182, 46, 1.25], [244, -44, 1.05], [216, -80, 1.2]
      ];
      oasisPalmCoords.forEach(([px, pz, sc], i) => {
        if (!this.isInsideOasisWater(px, pz)) this.placePalm(px, pz, sc, i * 0.9);
      });

      // 6. 초대형 오시리스 신전 + 신전 앞 금은보화 보물 더미!
      const temple = buildGrandOsirisTemple(stoneMat, trimMat, goldMat);
      temple.group.position.set(-14, 0, -54);
      this.group.add(temple.group);
      this.flames.push(...temple.flames);
      // 오시리스 신전 기단(68 x 56)에 딱 맞는 정밀 직사각형 OBB 충돌 (모서리·기둥 통과 원천 차단!)
      this.addSolidBox(-14, -54, 34.0, 28.0, 0);

      const treasure = buildTempleTreasureHoard(goldMat);
      treasure.group.position.set(-14, 0, -10);
      this.group.add(treasure.group);
      this.treasureSparkles.push(...treasure.sparkles);

      // 6-B. 언덕 내리막길 옆 램프의 요정 지니 (충돌 시 "모래폭풍 맛이 어때?") + 자스민 공주 (충돌 시 "조심하세요!")
      const genie = buildMagicLampGenie(goldMat);
      genie.group.scale.setScalar(2.35);
      genie.group.position.set(126, 0, -118);
      genie.group.rotation.y = -0.65;
      this.group.add(genie.group);
      this.genieRef = {
        ...genie,
        baseYaw: -0.65,
        shockTimer: 0
      };
      this.solidObstacles.push({ pos: new THREE.Vector3(126, 0, -118), radius: 5.2, type: 'genie', ref: this.genieRef });

      const jasmine = buildPrincessJasmine(goldMat);
      jasmine.group.scale.setScalar(2.15);
      jasmine.group.position.set(145, 0, -106);
      jasmine.group.rotation.y = -0.85;
      this.group.add(jasmine.group);
      this.jasmineRef = {
        ...jasmine,
        baseYaw: -0.85,
        shockTimer: 0
      };
      this.solidObstacles.push({ pos: new THREE.Vector3(145, 0, -106), radius: 4.0, type: 'jasmine', ref: this.jasmineRef });

      // 6-C. 하늘을 날아다니는 마법 융단의 알라딘! (고도 y=27~32)
      const aladdin = buildAladdinMagicCarpet(goldMat);
      this.group.add(aladdin.group);
      this.aladdinRef = aladdin;

      // 6-D. 피라미드 터널 전 도로 오른쪽 2연속 초대형 폭포 분수대!
      const fountain1 = buildLongDesertFountain(stoneMat, trimMat);
      fountain1.group.position.set(-96, 0, -34);
      this.group.add(fountain1.group);
      this.fountainTex = fountain1.waterTex;

      const fountain2 = buildLongDesertFountain(stoneMat, trimMat);
      fountain2.group.position.set(-96, 0, 6);
      this.group.add(fountain2.group);
      this.fountainTex2 = fountain2.waterTex;

      // 긴 분수대 2개 전체를 빈틈없이 막는 정밀 OBB 충돌 박스 (통과 불가!)
      this.addSolidBox(-96.2, -34, 4.9, 20.1, 0);
      this.addSolidBox(-96.2,   6, 4.9, 20.1, 0);

      // 6-E. 관중석 건너편 오벨리스크 3개!
      const glyphTex = makeHieroglyphTexture();
      [56, 74, 92].forEach((oz) => {
        const ob = buildEgyptianObelisk(stoneMat, goldMat, glyphTex);
        ob.position.set(-95, 0, oz);
        this.group.add(ob);
        this.solidObstacles.push({ pos: new THREE.Vector3(-95, 0, oz), radius: 3.1, type: 'wall' });
      });

      // 6-F. 석상 지나서 도로 왼쪽 코끼리 3마리!
      [[-134, 118, 0.9], [-145, 129, 0.55], [-136, 141, 1.25]].forEach(([ex, ez, ry], i) => {
        const el = buildDesertElephant(1.45);
        el.group.position.set(ex, 0, ez);
        el.group.rotation.y = ry;
        this.group.add(el.group);
        this.elephants.push({ ...el, phase: i * 1.4 });
        this.solidObstacles.push({ pos: new THREE.Vector3(ex, 0, ez), radius: 4.5, type: 'wall' });
      });

      // 6-G. 배두인 천막 지나 알리바바와 30인의 도적 + 보물 동굴! (로컬 -Z가 동굴 입구/도적 전면 -> rotation.y=0으로 도로 위 카트 정면 노출!)
      const aliBabaScene = buildAliBabaTreasureCave(stoneMat, goldMat);
      aliBabaScene.position.set(-8, 0, 195);
      aliBabaScene.rotation.y = 0;
      this.group.add(aliBabaScene);
      this.solidObstacles.push({ pos: new THREE.Vector3(-8, 0, 203), radius: 12, type: 'wall' });

      // 6-H. 하늘 높이 날아다니는 독수리 5마리 (알라딘과 겹치지 않도록 고도 y=48~64 & 넓은 궤도!)
      [
        { cx: -20, cz: -30, rx: 145, rz: 120, y: 50, speed: 0.24, phase: 0.0 },
        { cx:  40, cz:  10, rx: 165, rz: 135, y: 55, speed: -0.21, phase: 1.3 },
        { cx: -45, cz:  40, rx: 180, rz: 140, y: 60, speed: 0.19, phase: 2.6 },
        { cx:  25, cz: -60, rx: 155, rz: 125, y: 52, speed: -0.26, phase: 3.9 },
        { cx:   0, cz:  20, rx: 200, rz: 165, y: 64, speed: 0.17, phase: 5.1 }
      ].forEach((cfg, i) => {
        const eg = buildSoaringEagle(1.75 + (i % 2) * 0.25);
        this.group.add(eg.group);
        this.eagles.push({ ...eg, cfg });
      });

      // 7. [1.45배 확대된 초대형 고디테일 대스핑크스!] & 배두인 천막 마을
      const sphinx = buildGreatSphinx(stoneMat, trimMat, goldMat);
      sphinx.scale.setScalar(1.45);
      sphinx.position.set(16, 0, 92);
      sphinx.rotation.y = -0.3;
      this.group.add(sphinx);
      // 대스핑크스 석단(1.45배: 34.8 x 63.8)에 딱 맞는 정밀 회전 OBB 충돌 (앞발·뒷다리 통과 원천 차단!)
      this.addSolidBox(16, 92, 17.4, 31.9, -0.3);

      const camp = buildBedouinCamp(stoneMat);
      camp.group.position.set(34, 0, 192);
      camp.group.rotation.y = -0.22;
      this.group.add(camp.group);
      this.flames.push(camp.flame);

      // 8. 신들의 석상 정렬 배치 (갈림길 입구쪽 안쪽 석상 1개 삭제 -> 총 7개!)
      [-52, -68, -84, -100].forEach((sx) => {
        [-1, 1].forEach((side) => {
          if (sx === -52 && side === -1) return;
          const sz = 128 + side * (this.math.roadWidth * 0.5 + 5.8);
          const statue = buildEgyptianGodStatue(stoneMat, trimMat, goldMat);
          statue.position.set(sx, 0, sz);
          statue.rotation.y = side === 1 ? Math.PI : 0;
          this.group.add(statue);
          this.solidObstacles.push({ pos: new THREE.Vector3(sx, 0, sz), radius: 3.0, type: 'wall' });
        });
      });

      // 9. 3단 계단식 사암 응원석 + 풍성하게 늘린 야자수 숲 (충돌 포함)
      const stand = buildDesertGrandstand(stoneMat, trimMat);
      stand.group.position.set(-138, 0, 74);
      this.group.add(stand.group);
      this.spectators.push(...stand.specs);

      const extraPalms = [
        // 좌측 야자수 숲 확대
        [-144, 24, 1.2], [-156, 12, 1.35], [-142, 0, 1.1], [-154, -14, 1.3],
        [-144, -28, 1.2], [-160, -34, 1.4], [-146, -46, 1.15], [-158, -58, 1.3],
        [-138, -68, 1.05], [-164, -6, 1.25],
        // 우하단 야자수 숲 확대
        [136, 76, 1.2], [150, 86, 1.35], [134, 100, 1.15], [148, 112, 1.3],
        [126, 124, 1.2], [142, 134, 1.35], [162, 98, 1.25], [164, 120, 1.15],
        [118, 146, 1.2], [134, 156, 1.1],
        // 배두인 캠프 주변 야자수
        [12, 198, 1.2], [86, 186, 1.3], [64, 206, 1.15],
        // [야자나무 추가 1] 북서쪽 오르막 언덕 바깥쪽 7그루
        [-94, -184, 1.25], [-84, -192, 1.35], [-74, -186, 1.15], [-64, -196, 1.3],
        [-54, -188, 1.2],  [-44, -195, 1.35], [-36, -187, 1.18],
        // [야자나무 추가 2] 북동쪽 지니·자스민~오아시스 위쪽 7그루
        [160, -96, 1.25],  [170, -104, 1.35], [180, -98, 1.2],  [190, -108, 1.3],
        [200, -100, 1.25], [210, -106, 1.18], [166, -112, 1.3],
        // [야자나무 추가 3] 동쪽 오아시스 하단 7그루
        [176, 56, 1.25],   [188, 62, 1.35],   [200, 58, 1.2],   [212, 66, 1.3],
        [222, 60, 1.22],   [194, 72, 1.28],   [208, 76, 1.18],
        // [야자나무 추가 4] 남동쪽 상인 행렬 하단 7그루
        [102, 182, 1.25],  [114, 190, 1.35],  [126, 184, 1.2],  [138, 192, 1.3],
        [118, 202, 1.28],  [132, 204, 1.22],  [146, 198, 1.18]
      ];
      extraPalms.forEach(([px, pz, sc], i) => this.placePalm(px, pz, sc, i * 1.1));

      // 10. 낙타 숫자 대폭 확대 (16마리!) + 충돌 시 "낙타~!" 외치기!
      const camelSpots = [
        [-84, -24], [-72, -10], [-88, 12], [-76, 26], [-64, -108], [-44, -118],
        [-22, -114], [58, -52], [68, -32], [72, 22], [176, 18], [182, -52],
        [18, 188], [62, 198], [-12, 178], [-82, 158]
      ];
      camelSpots.forEach(([cx, cz], i) => {
        if (!this.isNearAnyRoad(cx, cz, 4.2) && !this.isInsideOasisWater(cx, cz)) {
          const builtC = buildCamel(1.12 + (i % 2) * 0.14);
          builtC.group.position.set(cx, 0, cz);
          builtC.group.rotation.y = i * 1.25;
          this.group.add(builtC.group);
          const cObj = {
            mesh: builtC.group,
            shoutSprite: builtC.shoutSprite,
            pos: new THREE.Vector3(cx, 0, cz),
            baseYaw: builtC.group.rotation.y,
            shockTimer: 0,
            phase: i * 0.7
          };
          this.camelList.push(cObj);
          this.solidObstacles.push({ pos: cObj.pos, radius: 2.4, type: 'camel', ref: cObj });
        }
      });


      // 10-B. [낙타와 상인 행렬 (카라반)! — 우하단 사막 횡단 행렬]
      const caravanPts = [
        [118, 132], [113, 141], [108, 150], [103, 159],
        [ 98, 168], [ 93, 177], [ 88, 186]
      ];
      const robePalette = [0x1d4ed8, 0xb91c1c, 0x047857, 0xd97706, 0x6d28d9];
      const turbanPalette = [0xfef3c7, 0xf8fafc, 0xfde68a, 0xe0f2fe];
      const cargoMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.9 });
      const ropeMat = new THREE.MeshStandardMaterial({ color: 0xd6b07c, roughness: 0.9 });

      caravanPts.forEach(([cx, cz], idx) => {
        if (this.isNearAnyRoad(cx, cz, 3.6)) return;
        const builtC = buildCamel(1.18);
        builtC.group.position.set(cx, 0, cz);
        // 행렬 진행 방향 (남서쪽에서 북동쪽 또는 북동쪽에서 남서쪽으로 줄지어 이동)
        const caravanYaw = Math.atan2(-5, 9);
        builtC.group.rotation.y = caravanYaw;

        // 양옆 짐보따리(향신료/비단 꾸러미)
        [-1.08, 1.08].forEach((sx) => {
          const sack = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.92, 1.25), cargoMat);
          sack.position.set(sx, 2.75, -0.1);
          builtC.group.add(sack);
        });

        // 낙타 위에 탑승한 사막 상인 라이더 (5마리 탑승)
        if (idx % 6 !== 5) {
          const rider = buildMerchantRider(robePalette[idx % robePalette.length], turbanPalette[idx % turbanPalette.length]);
          rider.position.set(0, 3.32, 0.25);
          builtC.group.add(rider);
        }

        this.group.add(builtC.group);
        const cObj = {
          mesh: builtC.group,
          shoutSprite: builtC.shoutSprite,
          pos: new THREE.Vector3(cx, 0, cz),
          baseYaw: caravanYaw,
          shockTimer: 0,
          phase: idx * 0.6
        };
        this.camelList.push(cObj);
        this.solidObstacles.push({ pos: cObj.pos, radius: 2.4, type: 'camel', ref: cObj });

        // 앞뒤 낙타를 잇는 고삐 줄 + 선두/중간/후미 도보 상인 안내원
        if (idx === 0 || idx === 3 || idx === caravanPts.length - 1) {
          const guide = buildMerchantRider(robePalette[(idx + 2) % robePalette.length], turbanPalette[(idx + 1) % turbanPalette.length]);
          guide.scale.setScalar(1.38);
          guide.position.set(cx + (idx === 0 ? 3.2 : -3.4), 0, cz + (idx === 0 ? -4.2 : 4.2));
          guide.rotation.y = caravanYaw;
          this.group.add(guide);
        }
        if (idx < caravanPts.length - 1) {
          const [nx, nz] = caravanPts[idx + 1];
          const midX = (cx + nx) * 0.5, midZ = (cz + nz) * 0.5;
          const dist = Math.hypot(nx - cx, nz - cz);
          const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, dist * 0.62, 5), ropeMat);
          rope.position.set(midX, 2.45, midZ);
          rope.rotation.x = Math.PI / 2;
          rope.rotation.z = -caravanYaw;
          this.group.add(rope);
        }
      });

      // 11. 미라 숫자 대폭 확대 (20마리!) — 본선/갈림길 도로 위에는 절대 배치되지 않도록 엄격 필터링!
      const mummyCandidates = [
        [ 76, 22], [ 46, 10], [ 16,  6], [-18, 12], [-56, 36], [-64, 62],
        [-64, 90], [ 62, 62], [ 44, 54], [-18, 58], [-26, 86], [-24, 108],
        [ 72, 86], [ 64, 112], [ 48, 128], [ 14, 130], [-18, 126], [-72, 42],
        [-84, 72], [ 42, -12], [ 20, -4], [-58, 12], [ 82, 40], [ 52, 74],
        // 맵 표시 "미라 늘리기" 구역 (신전 아래~갈림길 좌측 & 오벨리스크~석상 사이)
        [-68, -6], [-54, -2], [-40, 8], [-64, 18], [-48, 22], [-32, 20],
        [-74, 48], [-68, 60], [-78, 78], [-66, 84], [-74, 96], [-58, 78], [-52, 92], [-76, 30]
      ];
      mummyCandidates.forEach(([mx, mz], i) => {
        // 본선 도로와 갈림길 도로 위(여유폭 포함) 및 오아시스 물 위에는 절대 배치 금지!
        if (this.isNearAnyRoad(mx, mz, 3.8) || this.isInsideOasisWater(mx, mz)) return;
        const builtM = buildMummy(1.26);
        builtM.group.position.set(mx, 0, mz);
        builtM.group.rotation.y = i * 0.9;
        this.group.add(builtM.group);
        const mObj = {
          mesh: builtM.group,
          shoutSprite: builtM.shoutSprite,
          pos: new THREE.Vector3(mx, 0, mz),
          baseYaw: builtM.group.rotation.y,
          shockTimer: 0,
          phase: i * 0.8
        };
        this.mummyList.push(mObj);
        this.solidObstacles.push({ pos: mObj.pos, radius: 2.1, type: 'mummy', ref: mObj });
      });

      // 12. 기믹 & 물음표 상자 + 위쪽 갈림길 전용 부스터
      const built = this.math.buildGimmicksAndItems(this.group);
      this.gimmickColliders = built.gimmickColliders;
      if (this.archWaterfall) {
        this.gimmickColliders.push({ type: 'arch_waterfall', pos: this.archWaterfall.center.clone(), radius: 3.4 });
      }
      this.itemBoxes = built.itemBoxes;

      // 12-B. [이집트 신화 부조 벽] — 갈림길 서쪽 바깥 커브를 따라 5연속 고대 부조 석벽 배치!
      const reliefTex = makeEgyptianReliefTexture();
      const reliefFaceMat = new THREE.MeshStandardMaterial({ map: reliefTex, roughness: 0.84 });
      const reliefSideMat = new THREE.MeshStandardMaterial({ color: 0xb98d58, roughness: 0.9 });
      const reliefMaterials = [reliefSideMat, reliefSideMat, reliefSideMat, reliefSideMat, reliefFaceMat, reliefFaceMat];
      const reliefSteps = 5;
      const rStart = 0.56, rEnd = 0.92;
      for (let i = 0; i < reliefSteps; i++) {
        const uA = rStart + ((rEnd - rStart) * i) / reliefSteps;
        const uB = rStart + ((rEnd - rStart) * (i + 1)) / reliefSteps;
        const pA = altCurve.getPointAt(uA);
        const pB = altCurve.getPointAt(uB);
        const tanA = altCurve.getTangentAt(uA).normalize();
        const rgtA = new THREE.Vector3(-tanA.z, 0, tanA.x).normalize();
        const tanB = altCurve.getTangentAt(uB).normalize();
        const rgtB = new THREE.Vector3(-tanB.z, 0, tanB.x).normalize();
        const wA = pA.clone().addScaledVector(rgtA, 13.0);
        const wB = pB.clone().addScaledVector(rgtB, 13.0);
        const wMid = wA.clone().add(wB).multiplyScalar(0.5);
        const segLen = wA.distanceTo(wB) + 0.6;
        const wallYaw = Math.atan2(wB.x - wA.x, wB.z - wA.z) + Math.PI / 2;

        const wallMesh = new THREE.Mesh(new THREE.BoxGeometry(segLen, 10.5, 2.2), reliefMaterials);
        wallMesh.position.set(wMid.x, 5.25, wMid.z);
        wallMesh.rotation.y = wallYaw;
        wallMesh.castShadow = true;
        wallMesh.receiveShadow = true;
        this.group.add(wallMesh);

        // 상단 이집트 처마(카베토 코니스) + 황금 띠
        const cornice = new THREE.Mesh(new THREE.BoxGeometry(segLen + 0.4, 0.95, 2.9), trimMat);
        cornice.position.set(wMid.x, 10.85, wMid.z);
        cornice.rotation.y = wallYaw;
        this.group.add(cornice);

        // 부조 벽 두께(2.2m)와 길이에 딱 맞는 정밀 OBB 충돌 (보이지 않는 여백 완전 제거!)
        this.addSolidBox(wMid.x, wMid.z, segLen * 0.5, 1.15, wallYaw);
      }

      // 12-C. [갈림길 아이템 상자 줄 추가] — 갈림길 입구 부근(u=0.22) 4개 물음표 상자!
      const forkItemPt = altCurve.getPointAt(0.22);
      const forkItemTan = altCurve.getTangentAt(0.22).normalize();
      const forkItemRgt = new THREE.Vector3(-forkItemTan.z, 0, forkItemTan.x).normalize();
      const qTex = ProceduralTextures.questionMark();
      const forkBoxGeo = new THREE.BoxGeometry(1.55, 1.55, 1.55);
      [-5.4, -1.8, 1.8, 5.4].forEach((lat) => {
        const bPos = forkItemPt.clone().addScaledVector(forkItemRgt, lat);
        const bMat = new THREE.MeshStandardMaterial({
          map: qTex,
          emissive: 0xd97706,
          emissiveIntensity: 0.25,
          roughness: 0.25
        });
        const cube = new THREE.Mesh(forkBoxGeo, bMat);
        cube.position.set(bPos.x, 1.55, bPos.z);
        cube.castShadow = true;
        this.group.add(cube);
        this.itemBoxes.push({
          mesh: cube,
          baseY: 1.55,
          pos: bPos.clone(),
          cooldown: 0
        });
      });

      const midAlt = altCurve.getPointAt(0.5);
      const midTan = altCurve.getTangentAt(0.5).normalize();
      const altBoost = new THREE.Mesh(
        new THREE.PlaneGeometry(4.5, 8.0),
        new THREE.MeshStandardMaterial({ map: ProceduralTextures.boostChevron(), emissive: 0x14b8a6, emissiveIntensity: 0.55 })
      );
      altBoost.position.set(midAlt.x, 0.24, midAlt.z);
      altBoost.rotation.order = 'YXZ';
      altBoost.rotation.y = Math.atan2(midTan.x, midTan.z);
      altBoost.rotation.x = -Math.PI / 2;
      this.group.add(altBoost);
      this.gimmickColliders.push({ type: 'boost', pos: midAlt.clone(), radius: 3.8 });
    }

    isOnAltRoad(x, z, extraMargin = 0) {
      const r = 10.2 + extraMargin;
      const r2 = r * r;
      for (let i = 0; i < this.altSamples.length; i++) {
        const p = this.altSamples[i];
        const dx = x - p.x;
        const dz = z - p.z;
        if (dx * dx + dz * dz < r2) return true;
      }
      return false;
    }

    isNearAnyRoad(x, z, margin = 3.5) {
      if (this.math.getClosestPoint(x, z).dist < this.math.roadWidth * 0.5 + margin) return true;
      if (this.isOnAltRoad(x, z, margin)) return true;
      return false;
    }

    isInsideOasisWater(x, z) {
      for (let i = 0; i < this.oasisPools.length; i++) {
        const lb = this.oasisPools[i];
        const dx = (x - lb.x) / lb.rx;
        const dz = (z - lb.z) / lb.rz;
        if (dx * dx + dz * dz < 0.94) return true;
      }
      return false;
    }

    isInLake(x, z, closest) {
      // 오아시스 물에 빠졌는지 판정 -> KartController가 물 추락 + 노란 구조 드론으로 자동 복귀!
      if (this.isOnAltRoad(x, z, 0.5)) return false;
      const offRoad = Math.abs(closest.lateral) > (this.math.roadWidth * 0.5 + 0.6);
      return offRoad && this.isInsideOasisWater(x, z);
    }

    isArchWaterfallActive() {
      return !!this.archWaterfallActive;
    }

    isInCanyonGap(closest) {
      return closest.t >= this.canyonGapRange[0] + 0.002 && closest.t <= this.canyonGapRange[1] - 0.002;
    }

    triggerMummyShout(mummy) {
      mummy.shockTimer = 1.6;
      mummy.shoutSprite.visible = true;
    }

    triggerCamelShout(camel) {
      camel.shockTimer = 1.6;
      camel.shoutSprite.visible = true;
    }

    triggerGenieShout(genie) {
      genie.shockTimer = 2.2;
      if (genie.shoutSprite) genie.shoutSprite.visible = true;
    }

    triggerJasmineShout(jasmine) {
      jasmine.shockTimer = 2.2;
      if (jasmine.shoutSprite) jasmine.shoutSprite.visible = true;
    }

    update(dt, elapsed) {
      if (this.oasisTex) {
        this.oasisTex.offset.x = (elapsed * 0.03) % 1;
        this.oasisTex.offset.y = (elapsed * 0.02) % 1;
      }
      // 다층 모래 폭풍 층별 교차 회전 + 흔들림 애니메이션!
      this.stormTiers.forEach((st) => {
        st.mesh.rotation.y += dt * st.speed;
        st.mesh.position.x = st.cx + Math.cos(elapsed * 2.4 + st.tier * 0.9) * st.wobbleAmp;
        st.mesh.position.z = st.cz + Math.sin(elapsed * 2.4 + st.tier * 0.9) * st.wobbleAmp;
      });
      if (this.sandstormParticles && this.sandstormCenter) {
        const pos = this.sandstormParticles.geometry.attributes.position;
        for (let i = 0; i < pos.count; i++) {
          const dx = pos.getX(i) - this.sandstormCenter.x;
          const dz = pos.getZ(i) - this.sandstormCenter.z;
          const ang = Math.atan2(dz, dx) + dt * 2.6;
          const r = Math.sqrt(dx * dx + dz * dz);
          let y = pos.getY(i) + dt * 3.2;
          if (y > 22) y = 0.5;
          pos.setXYZ(i, this.sandstormCenter.x + Math.cos(ang) * r, y, this.sandstormCenter.z + Math.sin(ang) * r);
        }
        pos.needsUpdate = true;
      }
      this.boats.forEach((b) => {
        b.mesh.position.y = b.baseY + Math.sin(elapsed * 1.8 + b.phase) * 0.16;
        b.mesh.rotation.z = Math.sin(elapsed * 1.4 + b.phase) * 0.045;
      });
      this.treasureSparkles.forEach((ts) => {
        ts.mesh.rotation.y += dt * 2.4;
        ts.mesh.position.y = ts.baseY + Math.sin(elapsed * 3.0 + ts.phase) * 0.15;
      });
      if (this.fountainTex) {
        this.fountainTex.offset.y = (elapsed * 0.55) % 1;
      }
      if (this.fountainTex2) {
        this.fountainTex2.offset.y = (elapsed * 0.55) % 1;
      }
      if (this.archWaterfall) {
        const cycle = elapsed % 5.0;
        const isWarn = cycle >= 2.2 && cycle < 3.0;
        const isPour = cycle >= 3.0;
        this.archWaterfallActive = isPour;
        this.archWaterfall.warnPool.visible = isWarn;
        if (isWarn) {
          const pulse = 0.75 + Math.sin(elapsed * 18) * 0.25;
          this.archWaterfall.warnPool.scale.set(pulse, 1, pulse);
        }
        this.archWaterfall.waterfallMesh.visible = isPour;
        this.archWaterfall.splashRing.visible = isPour;
        if (isPour) {
          this.archWaterfall.waterTex.offset.y = (elapsed * 1.4) % 1;
          const sp = 0.92 + Math.sin(elapsed * 22) * 0.12;
          this.archWaterfall.splashRing.scale.set(sp, 1, sp);
        }
      }
      if (this.genieRef) {
        if (this.genieRef.shockTimer > 0) {
          this.genieRef.shockTimer = Math.max(0, this.genieRef.shockTimer - dt);
          const p = 1 - this.genieRef.shockTimer / 2.2;
          this.genieRef.genieBody.position.y = 2.9 + Math.abs(Math.sin(p * Math.PI * 3)) * 1.3;
          this.genieRef.genieBody.rotation.y = Math.sin(p * Math.PI * 6) * 0.55;
          if (this.genieRef.shockTimer === 0 && this.genieRef.shoutSprite) {
            this.genieRef.shoutSprite.visible = false;
          }
        } else {
          this.genieRef.genieBody.position.y = 2.9 + Math.sin(elapsed * 2.2) * 0.42;
          this.genieRef.genieBody.rotation.y = Math.sin(elapsed * 1.1) * 0.16;
        }
        this.genieRef.magicStars.forEach((ms) => {
          const a = ms.angle + elapsed * 1.6;
          ms.mesh.position.set(Math.cos(a) * ms.r, ms.y + Math.sin(elapsed * 3.0 + ms.angle) * 0.35, Math.sin(a) * ms.r);
          ms.mesh.rotation.y += dt * 3.0;
        });
      }
      if (this.jasmineRef) {
        if (this.jasmineRef.shockTimer > 0) {
          this.jasmineRef.shockTimer = Math.max(0, this.jasmineRef.shockTimer - dt);
          const p = 1 - this.jasmineRef.shockTimer / 2.2;
          this.jasmineRef.bodyGroup.position.y = 0.55 + Math.abs(Math.sin(p * Math.PI * 2.5)) * 0.85;
          this.jasmineRef.group.rotation.y = this.jasmineRef.baseYaw + Math.sin(p * Math.PI * 6) * 0.35;
          if (this.jasmineRef.shockTimer === 0) {
            this.jasmineRef.bodyGroup.position.y = 0.55;
            this.jasmineRef.group.rotation.y = this.jasmineRef.baseYaw;
            if (this.jasmineRef.shoutSprite) this.jasmineRef.shoutSprite.visible = false;
          }
        } else {
          this.jasmineRef.bodyGroup.position.y = 0.55 + Math.sin(elapsed * 2.0) * 0.08;
        }
      }
      if (this.aladdinRef) {
        const ang = elapsed * 0.32;
        const ax = 8 + Math.cos(ang) * 95;
        const az = 12 + Math.sin(ang) * 85;
        const ay = 28.5 + Math.sin(elapsed * 1.4) * 2.8;
        const nextX = 8 + Math.cos(ang + 0.05) * 95;
        const nextZ = 12 + Math.sin(ang + 0.05) * 85;
        this.aladdinRef.group.position.set(ax, ay, az);
        this.aladdinRef.group.rotation.y = Math.atan2(nextX - ax, nextZ - az);
        this.aladdinRef.group.rotation.z = Math.sin(elapsed * 1.8) * 0.12;
        this.aladdinRef.tassels.forEach((t, ti) => {
          t.rotation.x = Math.PI * 0.65 + Math.sin(elapsed * 7 + ti) * 0.25;
        });
      }
      this.elephants.forEach((el) => {
        el.ears.forEach((ear, ei) => {
          ear.rotation.y = (ei === 0 ? 1 : -1) * (0.32 + Math.sin(elapsed * 2.2 + el.phase) * 0.22);
        });
        el.trunk.rotation.x = Math.sin(elapsed * 1.6 + el.phase) * 0.2;
      });
      this.eagles.forEach((eg) => {
        const c = eg.cfg;
        const ang = elapsed * c.speed + c.phase;
        const ex = c.cx + Math.cos(ang) * c.rx;
        const ez = c.cz + Math.sin(ang) * c.rz;
        const ey = c.y + Math.sin(elapsed * 0.9 + c.phase) * 2.5;
        const nx = c.cx + Math.cos(ang + Math.sign(c.speed) * 0.05) * c.rx;
        const nz = c.cz + Math.sin(ang + Math.sign(c.speed) * 0.05) * c.rz;
        eg.group.position.set(ex, ey, ez);
        eg.group.rotation.y = Math.atan2(nx - ex, nz - ez);
        const flap = Math.sin(elapsed * 5.2 + c.phase) * 0.35;
        eg.wings.forEach((w) => { w.group.rotation.z = w.side * flap; });
      });
      this.flames.forEach((fl, i) => {
        fl.scale.set(1, 0.85 + Math.sin(elapsed * 12 + i) * 0.25, 1);
      });
      this.mummyList.forEach((m) => {
        if (m.shockTimer > 0) {
          m.shockTimer = Math.max(0, m.shockTimer - dt);
          const p = 1 - m.shockTimer / 1.6;
          m.mesh.position.y = Math.abs(Math.sin(p * Math.PI * 3)) * 2.4 * (1 - p * 0.4);
          m.mesh.rotation.y = m.baseYaw + Math.sin(p * Math.PI * 8) * 0.65;
          if (m.shockTimer === 0) {
            m.mesh.position.y = 0;
            m.mesh.rotation.y = m.baseYaw;
            m.shoutSprite.visible = false;
          }
        } else {
          m.mesh.rotation.z = Math.sin(elapsed * 2.4 + m.phase) * 0.08;
        }
      });
      this.camelList.forEach((c) => {
        if (c.shockTimer > 0) {
          c.shockTimer = Math.max(0, c.shockTimer - dt);
          const p = 1 - c.shockTimer / 1.6;
          c.mesh.position.y = Math.abs(Math.sin(p * Math.PI * 2.5)) * 2.0 * (1 - p * 0.4);
          c.mesh.rotation.y = c.baseYaw + Math.sin(p * Math.PI * 6) * 0.5;
          if (c.shockTimer === 0) {
            c.mesh.position.y = 0;
            c.mesh.rotation.y = c.baseYaw;
            c.shoutSprite.visible = false;
          }
        } else {
          c.mesh.rotation.y = c.baseYaw + Math.sin(elapsed * 0.9 + c.phase) * 0.12;
        }
      });
      this.spectators.forEach((sp) => {
        sp.mesh.position.y = sp.baseY + Math.abs(Math.sin(elapsed * 4.0 + sp.phase)) * 0.5;
      });
      this.itemBoxes.forEach((b) => {
        if (b.cooldown > 0) {
          b.cooldown = Math.max(0, b.cooldown - dt);
          b.mesh.visible = b.cooldown === 0;
        } else {
          b.mesh.rotation.y += dt * 2.1;
          b.mesh.position.y = b.baseY + Math.sin(elapsed * 3.2 + b.pos.x) * 0.25;
        }
      });
    }
  }

  global.EgyptDesertTrack = EgyptDesertTrack;
})(window);
