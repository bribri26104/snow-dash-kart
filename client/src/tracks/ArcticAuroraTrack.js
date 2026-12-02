// 2라운드 맵: 북극 오로라 익스프레스
// (수정얼음 터널 · 얼음성 지역 · 깨진 얼음 바닥 · 트리 3그루 광장 · 북극곰 · 오로라 & 산타 썰매)
(function (global) {
  function buildSnowman(scale = 1.0, scarfColor = 0xef4444) {
    const g = new THREE.Group();
    const snowMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.75 });
    const coalMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5 });
    const carrotMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.6 });
    const scarfMat = new THREE.MeshStandardMaterial({ color: scarfColor, roughness: 0.65 });
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 });

    const b1 = new THREE.Mesh(new THREE.SphereGeometry(1.15, 10, 10), snowMat);
    b1.position.y = 1.05;
    b1.castShadow = true;
    g.add(b1);

    const b2 = new THREE.Mesh(new THREE.SphereGeometry(0.85, 10, 10), snowMat);
    b2.position.y = 2.45;
    b2.castShadow = true;
    g.add(b2);

    const b3 = new THREE.Mesh(new THREE.SphereGeometry(0.62, 10, 10), snowMat);
    b3.position.y = 3.55;
    b3.castShadow = true;
    g.add(b3);

    // 목도리
    const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.64, 0.16, 6, 14), scarfMat);
    scarf.rotation.x = Math.PI / 2;
    scarf.position.y = 3.05;
    g.add(scarf);

    // 당근 코 & 눈 & 단추
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.65, 6), carrotMat);
    nose.rotation.x = Math.PI / 2;
    nose.position.set(0, 3.55, 0.78);
    g.add(nose);

    [-0.22, 0.22].forEach((x) => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 6), coalMat);
      eye.position.set(x, 3.72, 0.54);
      g.add(eye);
    });
    [2.2, 2.55, 2.85].forEach((y) => {
      const btn = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 6), coalMat);
      btn.position.set(0, y, 0.8);
      g.add(btn);
    });

    // 실크햇 모자
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.12, 10), coalMat);
    brim.position.y = 4.1;
    g.add(brim);
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.5, 0.85, 10), coalMat);
    crown.position.y = 4.55;
    g.add(crown);

    // 나뭇가지 양팔
    [-1, 1].forEach((side) => {
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.4, 5), woodMat);
      arm.position.set(side * 1.15, 2.65, 0);
      arm.rotation.z = side * -0.9;
      g.add(arm);
    });

    g.scale.setScalar(scale);
    return g;
  }

  function buildIgloo(scale = 1.0) {
    const g = new THREE.Group();
    const snowBlockMat = new THREE.MeshStandardMaterial({ color: 0xe0f2fe, roughness: 0.65, flatShading: true });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0xbae6fd, roughness: 0.55 });
    const warmMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 1.0 });

    // 반구형 이글루 돔
    const dome = new THREE.Mesh(new THREE.SphereGeometry(5.2, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.52), snowBlockMat);
    dome.castShadow = true;
    dome.receiveShadow = true;
    g.add(dome);

    // 이글루 입구 터널
    const tunnel = new THREE.Mesh(new THREE.CylinderGeometry(2.0, 2.2, 3.8, 10, 1, false, 0, Math.PI), trimMat);
    tunnel.rotation.z = Math.PI / 2;
    tunnel.rotation.y = Math.PI / 2;
    tunnel.position.set(0, 0, 4.6);
    g.add(tunnel);

    // 입구 안쪽 따뜻한 불빛
    const doorGlow = new THREE.Mesh(new THREE.CircleGeometry(1.55, 10), warmMat);
    doorGlow.position.set(0, 1.25, 5.1);
    g.add(doorGlow);

    const light = new THREE.PointLight(0xfde68a, 0.9, 24);
    light.position.set(0, 2.5, 6.2);
    g.add(light);

    g.scale.setScalar(scale);
    return g;
  }

  function buildGiftBox(size, boxColor, ribbonColor) {
    const g = new THREE.Group();
    const box = new THREE.Mesh(
      new THREE.BoxGeometry(size, size, size),
      new THREE.MeshStandardMaterial({ color: boxColor, roughness: 0.4 })
    );
    box.position.y = size * 0.5;
    box.castShadow = true;
    g.add(box);
    const rMat = new THREE.MeshStandardMaterial({ color: ribbonColor, emissive: ribbonColor, emissiveIntensity: 0.25 });
    const r1 = new THREE.Mesh(new THREE.BoxGeometry(size + 0.08, size + 0.08, size * 0.22), rMat);
    r1.position.y = size * 0.5;
    g.add(r1);
    const r2 = new THREE.Mesh(new THREE.BoxGeometry(size * 0.22, size + 0.08, size + 0.08), rMat);
    r2.position.y = size * 0.5;
    g.add(r2);
    return g;
  }

  function buildFairyLightStrand(pStart, pEnd, bulbCount = 9) {
    const g = new THREE.Group();
    const postMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.85 });
    [pStart, pEnd].forEach((pt) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 6.2, 7), postMat);
      post.position.set(pt.x, 3.1, pt.z);
      g.add(post);
    });

    const bulbColors = [0xfef08a, 0xfb7185, 0x38bdf8, 0x4ade80, 0xfbbf24, 0xc084fc];
    const linePts = [];
    for (let i = 0; i <= bulbCount; i++) {
      const f = i / bulbCount;
      const x = pStart.x + (pEnd.x - pStart.x) * f;
      const z = pStart.z + (pEnd.z - pStart.z) * f;
      const sag = Math.sin(f * Math.PI) * 1.4;
      const y = 5.9 - sag;
      linePts.push(new THREE.Vector3(x, y, z));
      if (i > 0 && i < bulbCount) {
        const col = bulbColors[i % bulbColors.length];
        const bulb = new THREE.Mesh(
          new THREE.SphereGeometry(0.32, 7, 7),
          new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 1.0 })
        );
        bulb.position.set(x, y - 0.25, z);
        g.add(bulb);
      }
    }
    const wireGeo = new THREE.BufferGeometry().setFromPoints(linePts);
    const wire = new THREE.Line(wireGeo, new THREE.LineBasicMaterial({ color: 0x334155 }));
    g.add(wire);
    return g;
  }

  function buildWinterSpectator(parkaColor, beanieColor, hasFlag = false) {
    const g = new THREE.Group();
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xfed7aa, roughness: 0.7 });
    const parkaMat = new THREE.MeshStandardMaterial({ color: parkaColor, roughness: 0.7 });
    const beanieMat = new THREE.MeshStandardMaterial({ color: beanieColor, roughness: 0.65 });

    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.58, 1.25, 8), parkaMat);
    body.position.y = 0.65;
    g.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.42, 8, 8), skinMat);
    head.position.y = 1.55;
    g.add(head);
    const beanie = new THREE.Mesh(new THREE.SphereGeometry(0.45, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.55), beanieMat);
    beanie.position.y = 1.65;
    g.add(beanie);
    const pom = new THREE.Mesh(new THREE.SphereGeometry(0.16, 6, 6), new THREE.MeshStandardMaterial({ color: 0xffffff }));
    pom.position.y = 2.15;
    g.add(pom);

    const armGeo = new THREE.CylinderGeometry(0.12, 0.12, 0.85, 6);
    [-1, 1].forEach((side) => {
      const arm = new THREE.Mesh(armGeo, parkaMat);
      arm.position.set(side * 0.56, 1.3, 0);
      arm.rotation.z = side * -0.65;
      g.add(arm);
    });
    if (hasFlag) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.6, 5), new THREE.MeshStandardMaterial({ color: 0xf8fafc }));
      pole.position.set(0.86, 2.0, 0);
      g.add(pole);
      const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 0.5), new THREE.MeshStandardMaterial({ color: beanieColor, side: THREE.DoubleSide }));
      flag.position.set(1.26, 2.5, 0);
      g.add(flag);
    }
    return g;
  }

  function buildSnowyPine(scale = 1) {
    const g = new THREE.Group();
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32 * scale, 0.45 * scale, 2.0 * scale, 6),
      new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.9 })
    );
    trunk.position.y = 1.0 * scale;
    g.add(trunk);

    const leafMat = new THREE.MeshStandardMaterial({ color: 0x14532d, roughness: 0.8 });
    const snowMat = new THREE.MeshStandardMaterial({ color: 0xf0f9ff, roughness: 0.6 });
    [
      { r: 2.0, h: 2.8, y: 2.8 },
      { r: 1.5, h: 2.4, y: 4.3 },
      { r: 0.95, h: 1.9, y: 5.6 }
    ].forEach((c) => {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(c.r * scale, c.h * scale, 7), leafMat);
      cone.position.y = c.y * scale;
      cone.castShadow = true;
      g.add(cone);

      const cap = new THREE.Mesh(new THREE.ConeGeometry(c.r * 0.68 * scale, c.h * 0.45 * scale, 7), snowMat);
      cap.position.y = (c.y + c.h * 0.3) * scale;
      g.add(cap);
    });
    return g;
  }

  function buildChristmasTree(scale = 1.0, withLight = true) {
    const g = new THREE.Group();
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(1.1, 1.5, 3.5, 8),
      new THREE.MeshStandardMaterial({ color: 0x6b3e26, roughness: 0.9 })
    );
    trunk.position.y = 1.75;
    g.add(trunk);

    const pineMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.75 });
    const layers = [
      { r: 6.4, h: 6.0, y: 5.5 },
      { r: 5.0, h: 5.2, y: 9.2 },
      { r: 3.6, h: 4.5, y: 12.6 },
      { r: 2.2, h: 3.6, y: 15.6 }
    ];
    const bulbColors = [0xfef08a, 0xfb7185, 0x38bdf8, 0x4ade80, 0xfbbf24];
    layers.forEach((l, li) => {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(l.r, l.h, 10), pineMat);
      cone.position.y = l.y;
      cone.castShadow = true;
      g.add(cone);

      const bulbCount = 10 - li * 2;
      for (let i = 0; i < bulbCount; i++) {
        const a = (i / bulbCount) * Math.PI * 2 + li * 0.5;
        const c = bulbColors[(i + li) % bulbColors.length];
        const bulb = new THREE.Mesh(
          new THREE.SphereGeometry(0.36, 8, 8),
          new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.9 })
        );
        bulb.position.set(Math.cos(a) * (l.r * 0.84), l.y - l.h * 0.28, Math.sin(a) * (l.r * 0.84));
        g.add(bulb);
      }
    });

    const star = new THREE.Mesh(
      new THREE.OctahedronGeometry(1.25, 0),
      new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfacc15, emissiveIntensity: 1.0 })
    );
    star.position.y = 18.2;
    g.add(star);

    const giftColors = [0xef4444, 0x3b82f6, 0xec4899, 0x10b981, 0xf59e0b];
    const giftCount = scale >= 0.9 ? 8 : 5;
    for (let i = 0; i < giftCount; i++) {
      const a = (i / giftCount) * Math.PI * 2;
      const dist = 4.5 + (i % 2) * 1.3;
      const size = 1.4 + (i % 3) * 0.4;
      const box = new THREE.Mesh(
        new THREE.BoxGeometry(size, size, size),
        new THREE.MeshStandardMaterial({ color: giftColors[i % giftColors.length], roughness: 0.4 })
      );
      box.position.set(Math.cos(a) * dist, size * 0.5, Math.sin(a) * dist);
      box.rotation.y = a;
      box.castShadow = true;
      g.add(box);
    }

    if (withLight) {
      const treeLight = new THREE.PointLight(0xfde68a, 1.4, 52);
      treeLight.position.set(0, 11, 0);
      g.add(treeLight);
    }
    g.scale.setScalar(scale);
    return g;
  }

  function buildCozyCabin() {
    const g = new THREE.Group();
    const walls = new THREE.Mesh(
      new THREE.BoxGeometry(6.5, 4.2, 5.2),
      new THREE.MeshStandardMaterial({ color: 0x7c4a21, roughness: 0.9 })
    );
    walls.position.y = 2.1;
    walls.castShadow = true;
    g.add(walls);

    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(5.5, 3.4, 4),
      new THREE.MeshStandardMaterial({ color: 0xf0f9ff, roughness: 0.65 })
    );
    roof.position.y = 5.7;
    roof.rotation.y = Math.PI / 4;
    roof.castShadow = true;
    g.add(roof);

    const winMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 0.95 });
    [-1.6, 1.6].forEach((x) => {
      const w = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.3), winMat);
      w.position.set(x, 2.3, 2.63);
      g.add(w);
    });
    return g;
  }

  function makeBearShockSprite() {
    const c = document.createElement('canvas');
    c.width = 160;
    c.height = 80;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#e0f2fe';
    ctx.beginPath();
    ctx.roundRect(10, 10, 140, 56, 20);
    ctx.fill();
    ctx.strokeStyle = '#0284c7';
    ctx.lineWidth = 6;
    ctx.stroke();
    ctx.fillStyle = '#0369a1';
    ctx.font = 'bold 34px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('크앙!', 80, 39);
    const tex = new THREE.CanvasTexture(c);
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true }));
    sp.scale.set(3.8, 1.9, 1);
    sp.position.set(0, 5.4, 0);
    sp.visible = false;
    return sp;
  }

  function buildPolarBear(scale = 1.15) {
    const g = new THREE.Group();
    const furMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.85, flatShading: true });
    const noseMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4 });
    const scarfMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.65 });

    // 묵직한 북극곰 몸통
    const body = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.85, 3.2), furMat);
    body.position.set(0, 1.75, 0);
    body.castShadow = true;
    g.add(body);

    // 빨간 겨울 목도리 포인트
    const scarf = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.38, 0.75), scarfMat);
    scarf.position.set(0, 2.3, 1.35);
    g.add(scarf);

    // 머리 & 주둥이 & 귀 & 눈/코
    const head = new THREE.Mesh(new THREE.BoxGeometry(1.45, 1.3, 1.5), furMat);
    head.position.set(0, 2.45, 2.05);
    head.castShadow = true;
    g.add(head);

    const snout = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.65, 0.7), furMat);
    snout.position.set(0, 2.22, 2.95);
    g.add(snout);

    const nose = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.24, 0.22), noseMat);
    nose.position.set(0, 2.4, 3.3);
    g.add(nose);

    [-0.56, 0.56].forEach((x) => {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.26, 7, 7), furMat);
      ear.position.set(x, 3.18, 1.85);
      g.add(ear);

      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.11, 6, 6), noseMat);
      eye.position.set(x * 0.68, 2.65, 2.8);
      g.add(eye);
    });

    // 4개 튼튼한 다리
    [[-0.72, 1.05], [0.72, 1.05], [-0.72, -1.05], [0.72, -1.05]].forEach(([x, z]) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.62, 1.15, 0.68), furMat);
      leg.position.set(x, 0.58, z);
      leg.castShadow = true;
      g.add(leg);
    });

    // 꼬리
    const tail = new THREE.Mesh(new THREE.SphereGeometry(0.32, 6, 6), furMat);
    tail.position.set(0, 1.95, -1.7);
    g.add(tail);

    const shockSprite = makeBearShockSprite();
    g.add(shockSprite);
    g.scale.setScalar(scale);
    return { group: g, shockSprite };
  }

  function buildSnowflakeCrest(mat) {
    const g = new THREE.Group();
    for (let i = 0; i < 6; i++) {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.35, 3.8, 0.22), mat);
      arm.rotation.z = (i / 6) * Math.PI;
      g.add(arm);
    }
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.75, 0), mat);
    g.add(core);
    return g;
  }

  function buildIceTower(iceBrickMat, trimMat, crystalMat, glowMat, height = 20, radius = 3.8) {
    const g = new THREE.Group();
    // 1단 튼튼한 얼음 기단
    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(radius * 1.15, radius * 1.3, 3.4, 8), trimMat);
    plinth.position.y = 1.7;
    plinth.castShadow = true;
    g.add(plinth);

    // 2단 얼음 벽돌 본체
    const body = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius * 1.08, height, 8), iceBrickMat);
    body.position.y = height * 0.5 + 2.0;
    body.castShadow = true;
    g.add(body);

    // 빛나는 고딕 아치 창문 4면
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const win = new THREE.Mesh(new THREE.BoxGeometry(1.1, 3.4, 0.25), glowMat);
      win.position.set(Math.sin(a) * (radius * 1.02), height * 0.62, Math.cos(a) * (radius * 1.02));
      win.rotation.y = a;
      g.add(win);
    }

    // 상단 발코니 링 & 얼음 치성
    const topY = height + 2.2;
    const balcony = new THREE.Mesh(new THREE.CylinderGeometry(radius * 1.24, radius * 1.05, 1.8, 8), trimMat);
    balcony.position.y = topY;
    g.add(balcony);

    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const pin = new THREE.Mesh(new THREE.ConeGeometry(0.65, 2.6, 5), crystalMat);
      pin.position.set(Math.cos(a) * (radius * 1.14), topY + 2.0, Math.sin(a) * (radius * 1.14));
      g.add(pin);
    }

    // 날렵한 수정 얼음 첨탑
    const spire = new THREE.Mesh(new THREE.ConeGeometry(radius * 1.05, 11.5, 8), crystalMat);
    spire.position.y = topY + 6.4;
    g.add(spire);

    // 탑 꼭대기 빛나는 별 결정
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.95, 0), glowMat);
    gem.position.y = topY + 12.6;
    g.add(gem);
    return g;
  }

  function buildIceCastleGate(pos, tangent, roadWidth, iceBrickMat, trimMat, crystalMat, glowMat, bannerMat) {
    const g = new THREE.Group();
    g.position.copy(pos);
    g.rotation.y = Math.atan2(tangent.x, tangent.z);
    const halfW = roadWidth * 0.5 + 3.4;

    [-halfW, halfW].forEach((x) => {
      const t = buildIceTower(iceBrickMat, trimMat, crystalMat, glowMat, 21, 4.0);
      t.position.set(x, 0, 0);
      g.add(t);

      // 수직 얼음 왕국 현수막
      const flag = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 6.5), bannerMat);
      flag.position.set(x, 12.5, 4.3);
      g.add(flag);
      const flagBack = flag.clone();
      flagBack.position.z = -4.3;
      g.add(flagBack);
    });

    // 문루 아치 교량 (얼음 벽돌 + 상단 장식 테두리)
    const archBeam = new THREE.Mesh(new THREE.BoxGeometry(halfW * 2, 5.2, 5.4), iceBrickMat);
    archBeam.position.set(0, 15.2, 0);
    archBeam.castShadow = true;
    g.add(archBeam);

    const archTrim = new THREE.Mesh(new THREE.BoxGeometry(halfW * 2 + 0.6, 1.0, 5.8), trimMat);
    archTrim.position.set(0, 18.0, 0);
    g.add(archTrim);

    // 아치 어깨 버팀 기둥
    [-halfW + 3.6, halfW - 3.6].forEach((x) => {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(2.8, 12.8, 5.0), trimMat);
      pillar.position.set(x, 6.4, 0);
      g.add(pillar);
    });

    // 중앙 대형 빛나는 눈꽃 문양 (앞/뒤)
    [-2.85, 2.85].forEach((z) => {
      const crest = buildSnowflakeCrest(glowMat);
      crest.position.set(0, 15.3, z);
      g.add(crest);
    });

    // 상단 수정 왕관 첨탑들
    for (let x = -halfW + 4.0; x <= halfW - 4.0; x += 3.2) {
      const peak = new THREE.Mesh(new THREE.ConeGeometry(0.95, 4.6, 5), crystalMat);
      peak.position.set(x, 20.6, 0);
      g.add(peak);
    }
    // 아치 아래 매달린 고드름 커튼
    for (let x = -roadWidth * 0.44; x <= roadWidth * 0.44; x += 2.2) {
      const icicle = new THREE.Mesh(new THREE.ConeGeometry(0.32, 2.6 + (Math.abs(x) < 4 ? 0.6 : 0), 5), crystalMat);
      icicle.rotation.x = Math.PI;
      icicle.position.set(x, 11.4, 0);
      g.add(icicle);
    }
    return g;
  }

  function buildIcePalaceKeep(iceBrickMat, trimMat, crystalMat, glowMat) {
    const g = new THREE.Group();
    // 1층 넓은 육각 얼음 기단
    const baseHall = new THREE.Mesh(new THREE.CylinderGeometry(18, 20, 10, 6), trimMat);
    baseHall.position.y = 5;
    g.add(baseHall);

    // 2층 메인 얼음 궁전 홀
    const mainHall = new THREE.Mesh(new THREE.CylinderGeometry(14, 15.5, 16, 6), iceBrickMat);
    mainHall.position.y = 16;
    g.add(mainHall);

    // 3층 크리스탈 돔 & 초대형 중앙 첨탑
    const upperCrown = new THREE.Mesh(new THREE.CylinderGeometry(9.5, 11, 8, 6), trimMat);
    upperCrown.position.y = 27;
    g.add(upperCrown);
    const centralSpire = new THREE.Mesh(new THREE.ConeGeometry(9.8, 24, 6), crystalMat);
    centralSpire.position.y = 43;
    g.add(centralSpire);

    // 궁전 정면 대형 장미창(눈꽃 문양)
    const rose = buildSnowflakeCrest(glowMat);
    rose.scale.setScalar(2.1);
    rose.position.set(0, 16.5, 14.8);
    g.add(rose);

    // 외곽 6개 수호 얼음 첨탑
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const t = buildIceTower(iceBrickMat, trimMat, crystalMat, glowMat, 18 + (i % 2) * 6, 3.2);
      t.position.set(Math.cos(a) * 16.5, 0, Math.sin(a) * 16.5);
      g.add(t);
    }

    const glow = new THREE.PointLight(0x7dd3fc, 1.8, 85);
    glow.position.set(0, 24, 0);
    g.add(glow);
    return g;
  }

  function buildSantaSleigh() {
    const g = new THREE.Group();
    const redMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xd97706, emissiveIntensity: 0.4, metalness: 0.6 });
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 });

    const sled = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.4, 4.2), redMat);
    sled.position.y = 0.9;
    g.add(sled);

    [-1.2, 1.2].forEach((x) => {
      const runner = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.25, 5.2), goldMat);
      runner.position.set(x, 0.12, 0.2);
      g.add(runner);
    });

    const santaBody = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.85, 1.6, 8), redMat);
    santaBody.position.set(0, 2.1, -0.4);
    g.add(santaBody);
    const santaHead = new THREE.Mesh(
      new THREE.SphereGeometry(0.55, 10, 10),
      new THREE.MeshStandardMaterial({ color: 0xfed7aa })
    );
    santaHead.position.set(0, 3.2, -0.4);
    g.add(santaHead);
    const beard = new THREE.Mesh(new THREE.SphereGeometry(0.42, 8, 8), whiteMat);
    beard.position.set(0, 2.95, 0.05);
    g.add(beard);
    const hat = new THREE.Mesh(new THREE.ConeGeometry(0.56, 1.1, 8), redMat);
    hat.position.set(0, 3.9, -0.45);
    hat.rotation.x = -0.25;
    g.add(hat);

    const deerMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.8 });
    const redNoseMat = new THREE.MeshStandardMaterial({ color: 0xff2244, emissive: 0xff2244, emissiveIntensity: 1.2 });
    [
      [-1.0, 5.2, false], [1.0, 5.2, false],
      [-1.0, 8.6, true],  [1.0, 8.6, false]
    ].forEach(([rx, rz, isRudolph]) => {
      const deer = new THREE.Group();
      deer.position.set(rx, 0.9, rz);
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.85, 1.8), deerMat);
      deer.add(body);
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.55, 0.75), deerMat);
      head.position.set(0, 0.65, 0.95);
      deer.add(head);
      if (isRudolph) {
        const nose = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), redNoseMat);
        nose.position.set(0, 0.65, 1.4);
        deer.add(nose);
      }
      g.add(deer);
    });

    const glow = new THREE.PointLight(0xfde047, 1.4, 38);
    glow.position.set(0, 2, 2);
    g.add(glow);
    return g;
  }

  function buildAuroraCurtain() {
    const uniforms = { uTime: { value: 0 } };
    const mat = new THREE.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      vertexShader: `
        uniform float uTime;
        varying vec2 vUv;
        void main() {
          vUv = uv;
          vec3 p = position;
          p.z += sin(p.x * 0.035 + uTime * 0.7) * 9.0 + cos(p.x * 0.018 - uTime * 0.45) * 6.0;
          p.y += sin(p.x * 0.025 + uTime * 0.5) * 3.5;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        varying vec2 vUv;
        void main() {
          float wave = 0.5 + 0.5 * sin(vUv.x * 16.0 + uTime * 1.1) * cos(vUv.x * 7.0 - uTime * 0.6);
          float vert = smoothstep(0.0, 0.3, vUv.y) * smoothstep(1.0, 0.15, vUv.y);
          float edge = smoothstep(0.0, 0.15, vUv.x) * smoothstep(1.0, 0.85, vUv.x);
          vec3 c1 = vec3(0.12, 0.95, 0.72);
          vec3 c2 = vec3(0.58, 0.35, 0.98);
          vec3 col = mix(c1, c2, vUv.y * 0.85 + 0.15 * sin(uTime + vUv.x * 5.0));
          float alpha = vert * edge * (0.35 + 0.55 * wave);
          gl_FragColor = vec4(col, alpha * 0.75);
        }
      `
    });
    const group = new THREE.Group();
    const ribbon1 = new THREE.Mesh(new THREE.PlaneGeometry(340, 58, 48, 8), mat);
    ribbon1.position.set(0, 68, -165);
    group.add(ribbon1);

    const ribbon2 = new THREE.Mesh(new THREE.PlaneGeometry(290, 48, 40, 8), mat);
    ribbon2.position.set(90, 62, -130);
    ribbon2.rotation.y = -0.55;
    group.add(ribbon2);

    return { group, uniforms };
  }

  class ArcticAuroraTrack {
    constructor(config, registry) {
      this.config = config;
      this.registry = registry;
      this.math = new TrackMath(config, 360);
      this.group = new THREE.Group();
      this.auroraUniforms = null;
      this.santaGroup = null;
      this.snowPoints = null;
      this.crackedWaterTex = null;
      this.crackedIceZone = null;
      this.iceFloes = [];
      this.bearList = [];
      this.spectators = [];
      this.solidObstacles = [];
      this.corridorRanges = [];
      this.build();
    }

    build() {
      // 1. 눈밭 지면 (도로보다 확실히 아래에 두어 지면 클리핑 완벽 방지)
      const ground = new THREE.Mesh(
        new THREE.PlaneGeometry(680, 680),
        new THREE.MeshStandardMaterial({ map: ProceduralTextures.snowGround(), roughness: 0.88 })
      );
      ground.rotation.x = -Math.PI / 2;
      ground.position.y = -0.35;
      ground.receiveShadow = true;
      this.group.add(ground);

      // 2. 반짝이는 4차선 빙판 도로 + 얼음 언덕 지지대 + 출발 게이트
      const road = this.math.buildRoadMesh(ProceduralTextures.iceRoad(), { roughness: 0.22, metalness: 0.18, yOffset: 0.14 });
      this.group.add(road);
      this.group.add(this.math.buildRoadBankMesh(0x38bdf8, 3.2));
      this.group.add(this.math.buildStartGate(0x2dd4bf));

      // 3. 밤하늘 오로라 셰이더 & 별빛 & 눈 파티클
      const aurora = buildAuroraCurtain();
      this.auroraUniforms = aurora.uniforms;
      this.group.add(aurora.group);

      const starCount = 340;
      const starPos = new Float32Array(starCount * 3);
      for (let i = 0; i < starCount; i++) {
        starPos[i * 3] = (Math.random() - 0.5) * 440;
        starPos[i * 3 + 1] = 52 + Math.random() * 95;
        starPos[i * 3 + 2] = (Math.random() - 0.5) * 440;
      }
      const starGeo = new THREE.BufferGeometry();
      starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
      this.group.add(new THREE.Points(
        starGeo,
        new THREE.PointsMaterial({ color: 0xe0f2fe, size: 1.25, transparent: true, opacity: 0.85 })
      ));

      const snowCount = 520;
      const snowArr = new Float32Array(snowCount * 3);
      for (let i = 0; i < snowCount; i++) {
        snowArr[i * 3] = (Math.random() - 0.5) * 280;
        snowArr[i * 3 + 1] = Math.random() * 68;
        snowArr[i * 3 + 2] = (Math.random() - 0.5) * 280;
      }
      const snowGeo = new THREE.BufferGeometry();
      snowGeo.setAttribute('position', new THREE.BufferAttribute(snowArr, 3));
      this.snowPoints = new THREE.Points(
        snowGeo,
        new THREE.PointsMaterial({ color: 0xffffff, size: 0.78, transparent: true, opacity: 0.8 })
      );
      this.group.add(this.snowPoints);

      // 4. [구역 A] 촘촘한 연속 아치형 수정얼음 동굴 (t = 0.24 ~ 0.51) + 벽 통과 원천 차단!
      const crystalShardMat = new THREE.MeshStandardMaterial({
        color: 0xa5f3fc,
        emissive: 0x38bdf8,
        emissiveIntensity: 0.52,
        roughness: 0.12,
        metalness: 0.28,
        transparent: true,
        opacity: 0.88
      });
      const violetCrystalMat = new THREE.MeshStandardMaterial({
        color: 0xc4b5fd,
        emissive: 0x7c3aed,
        emissiveIntensity: 0.45,
        roughness: 0.16,
        transparent: true,
        opacity: 0.86
      });

      const tStart = 0.24, tEnd = 0.51;
      const caveRadius = this.math.roadWidth * 0.5 + 2.4;
      this.corridorRanges.push({ tStart, tEnd, maxLateral: this.math.roadWidth * 0.5 + 0.9 });

      // 연속 곡선 아치형 동굴 외벽·천장 메쉬 (틈새 없는 진짜 수정 동굴!)
      const caveRings = 44;
      const arcSegs = 12;
      const cPos = [];
      const cUv = [];
      const cIdx = [];
      for (let i = 0; i <= caveRings; i++) {
        const t = tStart + ((tEnd - tStart) * i) / caveRings;
        const f = this.math.getFrameAt(t);
        const v = i / caveRings;
        for (let j = 0; j <= arcSegs; j++) {
          const theta = (j / arcSegs) * Math.PI; // 0(우측 바닥) -> PI/2(천장) -> PI(좌측 바닥)
          const rMod = caveRadius + Math.sin(i * 0.9 + j * 1.3) * 0.45;
          const lat = Math.cos(theta) * rMod;
          const up = Math.sin(theta) * (rMod * 0.92);
          const px = f.pos.x + f.right.x * lat;
          const py = f.pos.y + up - 0.3;
          const pz = f.pos.z + f.right.z * lat;
          cPos.push(px, py, pz);
          cUv.push(j / arcSegs, v);
        }
      }
      const stride = arcSegs + 1;
      for (let i = 0; i < caveRings; i++) {
        for (let j = 0; j < arcSegs; j++) {
          const a = i * stride + j;
          const b = a + 1;
          const c = a + stride;
          const d = c + 1;
          cIdx.push(a, b, c, b, d, c);
        }
      }
      const caveGeo = new THREE.BufferGeometry();
      caveGeo.setAttribute('position', new THREE.Float32BufferAttribute(cPos, 3));
      caveGeo.setAttribute('uv', new THREE.Float32BufferAttribute(cUv, 2));
      caveGeo.setIndex(cIdx);
      caveGeo.computeVertexNormals();
      const caveMesh = new THREE.Mesh(
        caveGeo,
        new THREE.MeshStandardMaterial({
          map: ProceduralTextures.iceCrystalWall(),
          emissive: 0x0369a1,
          emissiveIntensity: 0.35,
          roughness: 0.18,
          metalness: 0.25,
          transparent: true,
          opacity: 0.78,
          side: THREE.DoubleSide
        })
      );
      this.group.add(caveMesh);

      // 촘촘한 수정 리브 아치 + 벽면 크리스탈 군집 + 천장 고드름
      const ribCount = 30;
      for (let i = 0; i <= ribCount; i++) {
        const t = tStart + ((tEnd - tStart) * i) / ribCount;
        const f = this.math.getFrameAt(t);
        const yaw = Math.atan2(f.tangent.x, f.tangent.z);
        const ag = new THREE.Group();
        ag.position.copy(f.pos);
        ag.rotation.y = yaw;

        // 굵은 수정 아치 기둥
        const rib = new THREE.Mesh(
          new THREE.TorusGeometry(caveRadius - 0.15, 0.85, 6, 16, Math.PI),
          i % 3 === 0 ? violetCrystalMat : crystalShardMat
        );
        ag.add(rib);

        // 양쪽 벽면 수정 기둥 클러스터
        [-1, 1].forEach((side) => {
          const c1 = new THREE.Mesh(
            new THREE.ConeGeometry(1.5, 6.2 + (i % 3) * 1.6, 5),
            i % 2 === 0 ? crystalShardMat : violetCrystalMat
          );
          c1.position.set(side * (caveRadius - 0.4), 2.8, 0);
          c1.rotation.z = side * 0.32;
          ag.add(c1);
        });

        // 천장 고드름
        if (i % 2 === 0) {
          [-5.0, 0, 5.0].forEach((ix) => {
            const ic = new THREE.Mesh(new THREE.ConeGeometry(0.42, 2.8, 5), crystalShardMat);
            ic.rotation.x = Math.PI;
            ic.position.set(ix, caveRadius * 0.88 - 1.2, 0);
            ag.add(ic);
          });
        }
        this.group.add(ag);
      }

      // 5. [구역 B] 디테일한 대형 얼음성 지역 (t = 0.55 ~ 0.78) + 벽 통과 원천 차단!
      const iceBrickMat = new THREE.MeshStandardMaterial({
        map: ProceduralTextures.iceBrick(),
        color: 0xe0f2fe,
        emissive: 0x0284c7,
        emissiveIntensity: 0.18,
        roughness: 0.22,
        metalness: 0.22
      });
      const iceTrimMat = new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0369a1,
        emissiveIntensity: 0.25,
        roughness: 0.18,
        metalness: 0.35
      });
      const iceGlowMat = new THREE.MeshStandardMaterial({
        color: 0xe0f2fe,
        emissive: 0x38bdf8,
        emissiveIntensity: 0.95,
        roughness: 0.1
      });
      const iceBannerMat = new THREE.MeshStandardMaterial({
        color: 0x1d4ed8,
        emissive: 0x1e40af,
        emissiveIntensity: 0.25,
        side: THREE.DoubleSide
      });

      const cStart = 0.55, cEnd = 0.78;
      this.corridorRanges.push({ tStart: cStart, tEnd: cEnd, maxLateral: this.math.roadWidth * 0.5 + 1.2 });

      const fIceIn = this.math.getFrameAt(cStart);
      const fIceOut = this.math.getFrameAt(cEnd);
      this.group.add(buildIceCastleGate(fIceIn.pos, fIceIn.tangent, this.math.roadWidth, iceBrickMat, iceTrimMat, crystalShardMat, iceGlowMat, iceBannerMat));
      this.group.add(buildIceCastleGate(fIceOut.pos, fIceOut.tangent, this.math.roadWidth, iceBrickMat, iceTrimMat, crystalShardMat, iceGlowMat, iceBannerMat));

      // 연속 얼음 벽돌 성벽 + 기단 + 상단 띠 + 고딕 아치 창문 + 중간 망루 탑
      const iceSegs = 28;
      const iceWallOff = this.math.roadWidth * 0.5 + 3.0;
      for (let side of [-1, 1]) {
        const pts = [];
        for (let i = 0; i <= iceSegs; i++) {
          const t = cStart + ((cEnd - cStart) * i) / iceSegs;
          const f = this.math.getFrameAt(t);
          pts.push(f.pos.clone().addScaledVector(f.right, side * iceWallOff));
        }
        for (let i = 0; i < iceSegs; i++) {
          const pA = pts[i], pB = pts[i + 1];
          const len = pA.distanceTo(pB) + 0.55;
          const mid = pA.clone().add(pB).multiplyScalar(0.5);
          const yaw = Math.atan2(pB.x - pA.x, pB.z - pA.z);

          // 기단 + 얼음 벽돌 본벽 + 상단 테두리 + 뾰족한 수정 치성
          const base = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.8, len), iceTrimMat);
          base.position.set(mid.x, mid.y + 0.9, mid.z);
          base.rotation.y = yaw;
          this.group.add(base);

          const wall = new THREE.Mesh(new THREE.BoxGeometry(2.2, 7.6, len), iceBrickMat);
          wall.position.set(mid.x, mid.y + 5.2, mid.z);
          wall.rotation.y = yaw;
          wall.castShadow = true;
          this.group.add(wall);

          const topTrim = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.85, len), iceTrimMat);
          topTrim.position.set(mid.x, mid.y + 9.2, mid.z);
          topTrim.rotation.y = yaw;
          this.group.add(topTrim);

          const crest = new THREE.Mesh(new THREE.ConeGeometry(0.9, 2.8, 5), crystalShardMat);
          crest.position.set(mid.x, mid.y + 11.0, mid.z);
          this.group.add(crest);

          // 2칸마다 빛나는 아치 창문 & 보강 기둥
          if (i % 2 === 0) {
            const win = new THREE.Mesh(new THREE.BoxGeometry(2.35, 3.0, 1.2), iceGlowMat);
            win.position.set(mid.x, mid.y + 5.6, mid.z);
            win.rotation.y = yaw;
            this.group.add(win);
          }
        }

        // 성벽 중간 대형 얼음 망루 2개
        [0.33, 0.67].forEach((frac) => {
          const tp = pts[Math.floor(frac * iceSegs)];
          const tower = buildIceTower(iceBrickMat, iceTrimMat, crystalShardMat, iceGlowMat, 16.5, 3.4);
          tower.position.set(tp.x, tp.y, tp.z);
          this.group.add(tower);
        });
      }

      // 얼음성 중앙 궁전 본성 (다층 크리스탈 궁전 + 눈꽃 장미창 + 6개 첨탑)
      const fIceMid = this.math.getFrameAt(0.67);
      const palacePos = fIceMid.pos.clone().addScaledVector(fIceMid.right, -32);
      const palace = buildIcePalaceKeep(iceBrickMat, iceTrimMat, crystalShardMat, iceGlowMat);
      palace.position.set(palacePos.x, 0, palacePos.z);
      this.group.add(palace);

      // 6. [구역 C] 깨진 얼음 바닥 지역 (출발선 안쪽 코너 — 아래는 깊은 북극 얼음물!)
      const crX = -38, crZ = 56, crRx = 26, crRz = 24;
      this.crackedIceZone = { x: crX, z: crZ, rx: crRx, rz: crRz };
      this.crackedWaterTex = ProceduralTextures.lakeWater();

      // 깨진 얼음 아래 짙은 북극 바다 물
      const arcticPool = new THREE.Mesh(
        new THREE.CylinderGeometry(25, 25, 0.25, 28),
        new THREE.MeshStandardMaterial({
          map: this.crackedWaterTex,
          color: 0x0369a1,
          emissive: 0x0c4a6e,
          emissiveIntensity: 0.35,
          roughness: 0.14,
          metalness: 0.35
        })
      );
      arcticPool.position.set(crX, -0.22, crZ);
      arcticPool.scale.set(crRx / 25, 1, crRz / 25);
      this.group.add(arcticPool);

      // 물 위에 떠 있는 깨진 얼음 조각(유빙)들
      const floeMat = new THREE.MeshStandardMaterial({
        color: 0xe0f2fe,
        emissive: 0x38bdf8,
        emissiveIntensity: 0.15,
        roughness: 0.25,
        flatShading: true
      });
      const floeSpecs = [
        [-10, -8, 5.4], [6, -10, 4.8], [-12, 8, 5.0], [8, 7, 5.8],
        [0, 0, 4.4], [-2, 14, 4.0], [14, -2, 3.8], [-16, 0, 3.6]
      ];
      floeSpecs.forEach(([ox, oz, r], i) => {
        const fx = crX + ox, fz = crZ + oz;
        if (this.math.getClosestPoint(fx, fz).dist > this.math.roadWidth * 0.5 + 1.5) {
          const floe = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.85, 0.65, 6), floeMat);
          floe.position.set(fx, -0.02, fz);
          floe.rotation.y = i * 0.9;
          this.group.add(floe);
          this.iceFloes.push({ mesh: floe, phase: i * 1.1 });
        }
      });

      // 7. 중앙 크리스마스 트리 광장: 가운데 큰 트리 1개 + 양 옆 작은 트리 2개!
      const mainTree = this.registry.createWithFallback('landmarks', 'christmas_tree', () => buildChristmasTree(1.15, true));
      mainTree.position.set(-14, 0, 6);
      this.group.add(mainTree);

      const leftSmallTree = buildChristmasTree(0.62, false);
      leftSmallTree.position.set(-30, 0, 0);
      this.group.add(leftSmallTree);

      const rightSmallTree = buildChristmasTree(0.62, false);
      rightSmallTree.position.set(2, 0, 12);
      this.group.add(rightSmallTree);

      [
        { x: -22, z: -38, rot: 0.4 },
        { x: -16, z: 34,  rot: -0.6 },
        { x: 56,  z: 8,   rot: -1.4 }
      ].forEach((c) => {
        const cabin = buildCozyCabin();
        cabin.position.set(c.x, 0, c.z);
        cabin.rotation.y = c.rot;
        this.group.add(cabin);
      });

      // 8. 트랙 중간중간 귀여운 북극곰 배치 (충돌 시 "크앙!" 점프 반응)
      const bearCoords = [
        // 결승선 앞 코너 안쪽 북극곰 3마리 (image_92b9fb 편법 차단!)
        [-52,  84],
        [-45,  91],
        [-54,  95],
        // 트랙 주변 북극곰들
        [-42, -10],
        [-32, -62],
        [36,  -42],
        [4,   -18],
        [-4,   34],
        [36,   72],
        [-94,  38],
        // 하단 직선 바깥쪽 북극곰 밀집 지역 (5마리)
        [-36, 132],
        [-14, 136],
        [  8, 132],
        [ 30, 136],
        [ 48, 130]
      ];
      bearCoords.forEach(([bx, bz], idx) => {
        if (this.math.getClosestPoint(bx, bz).dist > this.math.roadWidth * 0.5 + 3.2) {
          const b = buildPolarBear(1.15 + (idx % 2) * 0.18);
          b.group.position.set(bx, 0, bz);
          b.group.rotation.y = (idx * 1.2) % (Math.PI * 2);
          this.group.add(b.group);
          const bearObj = {
            mesh: b.group,
            shockSprite: b.shockSprite,
            pos: new THREE.Vector3(bx, 0, bz),
            baseYaw: b.group.rotation.y,
            shockTimer: 0,
            phase: idx * 0.85
          };
          this.bearList.push(bearObj);
          this.solidObstacles.push({ pos: bearObj.pos, radius: 2.5, type: 'bear', ref: bearObj });
        }
      });

      // 9. 하늘을 나는 산타할아버지와 루돌프 썰매
      this.santaGroup = this.registry.createWithFallback('landmarks', 'santa_sleigh', () => buildSantaSleigh());
      this.santaGroup.position.set(0, 28, -20);
      this.group.add(this.santaGroup);

      // 10. 외곽 눈 덮인 침엽수
      const pineSpots = [
        [-116, -96], [-116, -28], [-118, 40], [-116, 106], [-28, -140], [60, -124],
        [114, -72], [108, 12], [118, 76], [90, 134], [-6, 144], [-86, 142],
        [-38, -18], [52, -38]
      ];
      pineSpots.forEach(([x, z], idx) => {
        if (this.math.getClosestPoint(x, z).dist > this.math.roadWidth * 0.9) {
          const p = buildSnowyPine(1.05 + (idx % 3) * 0.3);
          p.position.set(x, 0, z);
          this.group.add(p);
        }
      });

      // 10-A. [좌측 상단 바깥쪽] 얼음 언덕 + 응원 관중 (image_92d729)
      const iceHillBaseMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.35, flatShading: true });
      const iceHillTopMat = new THREE.MeshStandardMaterial({ color: 0xe0f2fe, roughness: 0.55, flatShading: true });
      const parkaCols = [0xef4444, 0xf59e0b, 0xec4899, 0x10b981, 0x8b5cf6, 0x3b82f6];
      const beanieCols = [0xfef08a, 0x38bdf8, 0xfb7185, 0xffffff, 0x4ade80];
      const iceHillSpecs = [
        { x: -102, z: -72, r: 12.5, h: 6.5 },
        { x: -104, z: -46, r: 14.0, h: 7.4 },
        { x: -102, z: -18, r: 12.5, h: 6.2 }
      ];
      iceHillSpecs.forEach((m, mi) => {
        const base = new THREE.Mesh(new THREE.CylinderGeometry(m.r * 0.85, m.r * 1.05, m.h * 0.65, 10), iceHillBaseMat);
        base.position.set(m.x, m.h * 0.32, m.z);
        this.group.add(base);
        const top = new THREE.Mesh(new THREE.CylinderGeometry(m.r * 0.76, m.r * 0.86, m.h * 0.38, 10), iceHillTopMat);
        top.position.set(m.x, m.h * 0.82, m.z);
        this.group.add(top);
        this.solidObstacles.push({ pos: new THREE.Vector3(m.x, 0, m.z), radius: m.r * 0.96, type: 'hill' });

        for (let k = 0; k < 6; k++) {
          const ang = (k / 6) * Math.PI * 2 + mi * 0.4;
          const dist = m.r * (0.28 + (k % 2) * 0.25);
          const sp = buildWinterSpectator(
            parkaCols[(mi * 2 + k) % parkaCols.length],
            beanieCols[(mi + k) % beanieCols.length],
            k % 2 === 0
          );
          const sx = m.x + Math.cos(ang) * dist;
          const sz = m.z + Math.sin(ang) * dist;
          sp.position.set(sx, m.h + 0.05, sz);
          sp.rotation.y = Math.PI * 0.5; // 도로 쪽 바라보며 응원
          this.group.add(sp);
          this.spectators.push({ mesh: sp, baseY: m.h + 0.05, phase: mi * 1.1 + k * 0.8 });
        }
      });

      // 10-B. [좌측 하단 출발선 바깥쪽] 눈 덮인 나무 밀집 숲 (18그루)
      const denseForest = [
        [-102, 54], [-116, 60], [-98, 68], [-112, 74], [-126, 70],
        [-104, 82], [-118, 86], [-96, 94], [-110, 98], [-124, 92],
        [-102, 108], [-116, 112], [-94, 118], [-128, 106], [-108, 122],
        [-122, 124], [-132, 82], [-134, 60]
      ];
      denseForest.forEach(([fx, fz], idx) => {
        if (this.math.getClosestPoint(fx, fz).dist > this.math.roadWidth * 0.65) {
          const p = buildSnowyPine(0.95 + (idx % 4) * 0.24);
          p.position.set(fx, 0, fz);
          this.group.add(p);
        }
      });

      // 10-C. [하단 직선 안쪽] 이글루 + 선물상자 + 빛나는 꼬마전구 줄 장식 마을!
      const igloo1 = buildIgloo(1.05);
      igloo1.position.set(-10, 0, 82);
      igloo1.rotation.y = 0.25;
      this.group.add(igloo1);
      this.solidObstacles.push({ pos: new THREE.Vector3(-10, 0, 82), radius: 5.5, type: 'wall' });

      const igloo2 = buildIgloo(0.92);
      igloo2.position.set(16, 0, 80);
      igloo2.rotation.y = -0.35;
      this.group.add(igloo2);
      this.solidObstacles.push({ pos: new THREE.Vector3(16, 0, 80), radius: 5.0, type: 'wall' });

      const giftPalette = [
        [0xef4444, 0xfef08a], [0x3b82f6, 0xffffff], [0x10b981, 0xfb7185],
        [0xf59e0b, 0xef4444], [0xa855f7, 0xfde047], [0xec4899, 0xbae6fd]
      ];
      const giftCoords = [
        [-22, 88, 2.2], [-18, 84, 1.7], [-2, 88, 2.4], [3, 84, 1.8],
        [6, 89, 1.5], [24, 86, 2.3], [28, 82, 1.8], [10, 74, 2.0],
        [-4, 74, 1.9], [-16, 72, 2.1], [22, 74, 1.6], [0, 80, 2.0]
      ];
      giftCoords.forEach(([gx, gz, sz], i) => {
        const [bc, rc] = giftPalette[i % giftPalette.length];
        const gb = buildGiftBox(sz, bc, rc);
        gb.position.set(gx, 0, gz);
        gb.rotation.y = i * 0.6;
        this.group.add(gb);
      });

      // 빛나는 꼬마전구 줄 장식 3줄 연결
      this.group.add(buildFairyLightStrand(new THREE.Vector3(-24, 0, 90), new THREE.Vector3(2, 0, 91), 10));
      this.group.add(buildFairyLightStrand(new THREE.Vector3(2, 0, 91), new THREE.Vector3(28, 0, 89), 10));
      this.group.add(buildFairyLightStrand(new THREE.Vector3(-20, 0, 72), new THREE.Vector3(24, 0, 72), 12));

      // 10-D. [하단 직선 바깥쪽] 눈사람 밀집 지역 (7개 + 위에서 배치한 북극곰 5마리)
      const snowmanCoords = [
        [-46, 134, 1.15, 0xef4444],
        [-25, 138, 1.05, 0x3b82f6],
        [ -4, 133, 1.25, 0x10b981],
        [ 18, 138, 1.10, 0xec4899],
        [ 38, 133, 1.20, 0xf59e0b],
        [ 56, 136, 1.05, 0x8b5cf6],
        [-12, 128, 0.95, 0xef4444]
      ];
      snowmanCoords.forEach(([sx, sz, sc, col], i) => {
        const sm = buildSnowman(sc, col);
        sm.position.set(sx, 0, sz);
        sm.rotation.y = Math.PI + (i % 3 - 1) * 0.25; // 트랙을 바라보도록 배치
        this.group.add(sm);
      });

      // 11. 기믹(얼음 구덩이·가속 패드·점프대) & 물음표 상자
      const built = this.math.buildGimmicksAndItems(this.group);
      this.gimmickColliders = built.gimmickColliders;
      this.itemBoxes = built.itemBoxes;
    }

    isInLake(x, z, closest) {
      // 깨진 얼음 바닥 아래 북극 물에 빠졌는지 판정 (구조 드론 복귀 연동!)
      if (!this.crackedIceZone) return false;
      const dx = (x - this.crackedIceZone.x) / this.crackedIceZone.rx;
      const dz = (z - this.crackedIceZone.z) / this.crackedIceZone.rz;
      const inZone = (dx * dx + dz * dz) < 0.96;
      const offRoad = Math.abs(closest.lateral) > (this.math.roadWidth * 0.5 + 0.8);
      return inZone && offRoad;
    }

    triggerBearShock(bear) {
      bear.shockTimer = 1.4;
      bear.shockSprite.visible = true;
    }

    update(dt, elapsed) {
      if (this.auroraUniforms) {
        this.auroraUniforms.uTime.value = elapsed;
      }
      if (this.crackedWaterTex) {
        this.crackedWaterTex.offset.x = (elapsed * 0.025) % 1;
        this.crackedWaterTex.offset.y = (elapsed * 0.018) % 1;
      }
      this.iceFloes.forEach((fl) => {
        fl.mesh.position.y = -0.02 + Math.sin(elapsed * 1.8 + fl.phase) * 0.08;
      });
      this.spectators.forEach((sp) => {
        sp.mesh.position.y = sp.baseY + Math.abs(Math.sin(elapsed * 4.0 + sp.phase)) * 0.55;
      });
      this.bearList.forEach((b) => {
        if (b.shockTimer > 0) {
          b.shockTimer = Math.max(0, b.shockTimer - dt);
          const p = 1 - b.shockTimer / 1.4;
          b.mesh.position.y = Math.abs(Math.sin(p * Math.PI * 2.5)) * 2.2 * (1 - p * 0.4);
          b.mesh.rotation.y = b.baseYaw + Math.sin(p * Math.PI * 6) * 0.55;
          if (b.shockTimer === 0) {
            b.mesh.position.y = 0;
            b.mesh.rotation.y = b.baseYaw;
            b.shockSprite.visible = false;
          }
        } else {
          b.mesh.rotation.y = b.baseYaw + Math.sin(elapsed * 1.1 + b.phase) * 0.14;
        }
      });
      if (this.santaGroup) {
        const a = elapsed * 0.32;
        const rx = 76;
        const rz = 92;
        const nx = Math.cos(a) * rx;
        const nz = Math.sin(a) * rz;
        const ny = 28 + Math.sin(elapsed * 1.4) * 3.2;
        const dx = -Math.sin(a) * rx;
        const dz = Math.cos(a) * rz;
        this.santaGroup.position.set(nx, ny, nz);
        this.santaGroup.rotation.y = Math.atan2(dx, dz);
      }
      if (this.snowPoints) {
        const pos = this.snowPoints.geometry.attributes.position;
        for (let i = 0; i < pos.count; i++) {
          let y = pos.getY(i) - dt * 5.2;
          if (y < 0) y = 68;
          pos.setY(i, y);
        }
        pos.needsUpdate = true;
      }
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

  global.ArcticAuroraTrack = ArcticAuroraTrack;
})(window);
