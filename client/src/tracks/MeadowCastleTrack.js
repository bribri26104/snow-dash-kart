// 1라운드 맵: 초원 성채 서킷 (들판 -> 중세 성채 & 본성 -> 호수 목조 다리 -> 양 떼 코너 & 진흙 헤어핀)
(function (global) {
  function buildLowPolyTree(scale = 1, isPine = true) {
    const g = new THREE.Group();
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.35 * scale, 0.5 * scale, 2.2 * scale, 6),
      new THREE.MeshStandardMaterial({ color: 0x784421, roughness: 0.9 })
    );
    trunk.position.y = 1.1 * scale;
    trunk.castShadow = true;
    g.add(trunk);

    if (isPine) {
      const mat = new THREE.MeshStandardMaterial({ color: 0x2e7d32, roughness: 0.8 });
      [
        { r: 2.1, h: 3.2, y: 3.2 },
        { r: 1.65, h: 2.8, y: 4.8 },
        { r: 1.1, h: 2.2, y: 6.2 }
      ].forEach((c) => {
        const cone = new THREE.Mesh(new THREE.ConeGeometry(c.r * scale, c.h * scale, 7), mat);
        cone.position.y = c.y * scale;
        cone.castShadow = true;
        g.add(cone);
      });
    } else {
      const crown = new THREE.Mesh(
        new THREE.DodecahedronGeometry(2.1 * scale, 0),
        new THREE.MeshStandardMaterial({ color: 0x4caf50, roughness: 0.85 })
      );
      crown.position.y = 3.5 * scale;
      crown.castShadow = true;
      g.add(crown);
    }
    return g;
  }

  function buildCloud(scale = 1) {
    const g = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, flatShading: true });
    [
      [0, 0, 0, 3.8],
      [-3.4, -0.4, 0.5, 2.8],
      [3.5, -0.3, -0.4, 3.0],
      [1.2, 1.2, 0.2, 2.5],
      [-1.5, 0.9, -0.6, 2.3]
    ].forEach(([x, y, z, r]) => {
      const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(r * scale, 1), mat);
      puff.position.set(x * scale, y * scale, z * scale);
      g.add(puff);
    });
    return g;
  }

  function buildHotAirBalloon(colorA, colorB) {
    const g = new THREE.Group();
    const matA = new THREE.MeshStandardMaterial({ color: colorA, roughness: 0.45 });
    const matB = new THREE.MeshStandardMaterial({ color: colorB, roughness: 0.45 });
    const ropeMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 });
    const basketMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.85 });

    const bulb = new THREE.Mesh(new THREE.SphereGeometry(4.4, 14, 12), matA);
    bulb.scale.set(1, 1.15, 1);
    bulb.position.y = 7.4;
    g.add(bulb);

    const band = new THREE.Mesh(new THREE.TorusGeometry(4.32, 0.65, 8, 18), matB);
    band.rotation.x = Math.PI / 2;
    band.position.y = 7.4;
    g.add(band);

    const neck = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 1.15, 2.4, 10), matB);
    neck.position.y = 3.2;
    g.add(neck);

    [[-0.8, -0.8], [0.8, -0.8], [-0.8, 0.8], [0.8, 0.8]].forEach(([rx, rz]) => {
      const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.1, 4), ropeMat);
      rope.position.set(rx, 1.5, rz);
      g.add(rope);
    });

    const basket = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.4, 2.0), basketMat);
    basket.position.y = 0.2;
    g.add(basket);
    return g;
  }

  function buildWatchTower(stoneMat, trimMat, roofMat, bannerMat, height = 16, radius = 3.6, hasRoof = false) {
    const g = new THREE.Group();
    const base = new THREE.Mesh(new THREE.CylinderGeometry(radius * 1.12, radius * 1.25, 3.2, 12), trimMat);
    base.position.y = 1.6;
    base.castShadow = true;
    g.add(base);

    const body = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius * 1.06, height, 12), stoneMat);
    body.position.y = height * 0.5 + 1.2;
    body.castShadow = true;
    body.receiveShadow = true;
    g.add(body);

    // 망루 상단 돌출부
    const crownY = height + 1.4;
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(radius * 1.18, radius * 1.02, 2.0, 12), trimMat);
    crown.position.y = crownY;
    crown.castShadow = true;
    g.add(crown);

    if (hasRoof) {
      const roof = new THREE.Mesh(new THREE.ConeGeometry(radius * 1.32, 6.2, 12), roofMat);
      roof.position.y = crownY + 4.0;
      roof.castShadow = true;
      g.add(roof);
    } else {
      // 원형 치성(성가퀴)
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const m = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.4, 1.0), trimMat);
        m.position.set(Math.cos(a) * (radius * 1.04), crownY + 1.5, Math.sin(a) * (radius * 1.04));
        m.rotation.y = -a;
        g.add(m);
      }
      // 깃발
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 4.8, 6), trimMat);
      pole.position.y = crownY + 3.4;
      g.add(pole);
      const flag = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 1.6), bannerMat);
      flag.position.set(1.5, crownY + 4.9, 0);
      g.add(flag);
    }

    // 세로 문양 현수막
    const hang = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 4.8), bannerMat);
    hang.position.set(0, height * 0.62, radius * 1.06);
    g.add(hang);

    return g;
  }

  function buildGrandCastleGate(pos, tangent, roadWidth, stoneMat, trimMat, roofMat, bannerMat) {
    const g = new THREE.Group();
    g.position.copy(pos);
    g.rotation.y = Math.atan2(tangent.x, tangent.z);

    const halfW = roadWidth * 0.5 + 3.2;
    const gateHeight = 13.5;

    // 좌우 대형 석조 탑
    [-halfW, halfW].forEach((x) => {
      const t = buildWatchTower(stoneMat, trimMat, roofMat, bannerMat, 17, 3.8, false);
      t.position.set(x, 0, 0);
      g.add(t);
    });

    // 아치 상단 석조 성문 벽체 (두께감 있는 중세 문루)
    const upperWall = new THREE.Mesh(new THREE.BoxGeometry(halfW * 2, 5.2, 5.4), stoneMat);
    upperWall.position.set(0, gateHeight, 0);
    upperWall.castShadow = true;
    upperWall.receiveShadow = true;
    g.add(upperWall);

    // 양측 아치 어깨 기둥 (아치 개구부 연출)
    [-halfW + 3.6, halfW - 3.6].forEach((x) => {
      const buttress = new THREE.Mesh(new THREE.BoxGeometry(3.2, 11.2, 5.2), trimMat);
      buttress.position.set(x, 5.6, 0);
      buttress.castShadow = true;
      g.add(buttress);
    });

    // 아치형 철격자(포트쿨리스) 상단 장식
    const ironMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.5, roughness: 0.5 });
    const barBeam = new THREE.Mesh(new THREE.BoxGeometry(roadWidth + 1.2, 0.8, 0.8), ironMat);
    barBeam.position.set(0, 10.6, 0);
    g.add(barBeam);
    for (let x = -roadWidth * 0.45; x <= roadWidth * 0.45; x += 2.2) {
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.24, 1.6, 6), ironMat);
      spike.rotation.x = Math.PI;
      spike.position.set(x, 9.7, 0);
      g.add(spike);
    }

    // 문루 상단 성가퀴(치성) & 중앙 문장 배너
    for (let x = -halfW + 3.0; x <= halfW - 3.0; x += 2.4) {
      [-2.3, 2.3].forEach((z) => {
        const m = new THREE.Mesh(new THREE.BoxGeometry(1.35, 1.5, 0.9), trimMat);
        m.position.set(x, gateHeight + 3.3, z);
        g.add(m);
      });
    }
    [-2.75, 2.75].forEach((z) => {
      const crest = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 3.6), bannerMat);
      crest.position.set(0, gateHeight + 0.1, z);
      g.add(crest);
    });

    return g;
  }

  function buildCastleKeep(stoneMat, trimMat, roofMat, bannerMat) {
    // 컨셉아트의 우상단 본성(천수각)과 중세 안뜰 건물군
    const g = new THREE.Group();

    const mainHall = new THREE.Mesh(new THREE.BoxGeometry(24, 18, 18), stoneMat);
    mainHall.position.set(0, 9, 0);
    mainHall.castShadow = true;
    mainHall.receiveShadow = true;
    g.add(mainHall);

    // 본성 경사 지붕 (테라코타 주황빛 기와)
    const hallRoof = new THREE.Mesh(new THREE.ConeGeometry(16, 8.5, 4), roofMat);
    hallRoof.position.set(0, 22.2, 0);
    hallRoof.rotation.y = Math.PI / 4;
    hallRoof.castShadow = true;
    g.add(hallRoof);

    // 모서리 4개 첨탑
    [[-11, -8], [11, -8], [-11, 8], [11, 8]].forEach(([x, z], i) => {
      const t = buildWatchTower(stoneMat, trimMat, roofMat, bannerMat, 21 + (i % 2) * 3, 3.3, i % 2 === 0);
      t.position.set(x, 0, z);
      g.add(t);
    });

    // 아치 창문 장식
    const winMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4 });
    [-6, 0, 6].forEach((x) => {
      const w = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 3.8), winMat);
      w.position.set(x, 12, 9.08);
      g.add(w);
    });

    return g;
  }

  function buildMarketTent(colorHex) {
    const g = new THREE.Group();
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 });
    [[-1.6, -1.6], [1.6, -1.6], [-1.6, 1.6], [1.6, 1.6]].forEach(([x, z]) => {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 2.8, 6), poleMat);
      p.position.set(x, 1.4, z);
      g.add(p);
    });
    const canopy = new THREE.Mesh(
      new THREE.ConeGeometry(2.8, 1.7, 4),
      new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.7 })
    );
    canopy.position.y = 3.5;
    canopy.rotation.y = Math.PI / 4;
    canopy.castShadow = true;
    g.add(canopy);
    return g;
  }

  function makeShockSprite() {
    const c = document.createElement('canvas');
    c.width = 160;
    c.height = 80;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.roundRect(10, 10, 140, 56, 20);
    ctx.fill();
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 6;
    ctx.stroke();
    ctx.fillStyle = '#b91c1c';
    ctx.font = 'bold 34px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('메에~!', 80, 39);
    const tex = new THREE.CanvasTexture(c);
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true }));
    sp.scale.set(3.4, 1.7, 1);
    sp.position.set(0, 3.6, 0);
    sp.visible = false;
    return sp;
  }

  function buildSheep() {
    const g = new THREE.Group();
    const woolMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.92, flatShading: true });
    const faceMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.8 });
    const eyeWhite = new THREE.MeshStandardMaterial({ color: 0xffffff });
    const pupilMat = new THREE.MeshStandardMaterial({ color: 0x0f172a });

    // 복슬복슬한 양털 몸통 (여러 구 조합)
    const body = new THREE.Mesh(new THREE.DodecahedronGeometry(1.35, 1), woolMat);
    body.scale.set(1.0, 0.92, 1.25);
    body.position.set(0, 1.35, 0);
    body.castShadow = true;
    g.add(body);

    [[0.65, 1.55, 0.45], [-0.65, 1.5, -0.35], [0, 1.85, -0.55]].forEach(([x, y, z]) => {
      const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(0.75, 0), woolMat);
      puff.position.set(x, y, z);
      g.add(puff);
    });

    // 머리 & 귀 & 눈
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.88, 1.15), faceMat);
    head.position.set(0, 1.65, 1.55);
    head.castShadow = true;
    g.add(head);

    const woolTop = new THREE.Mesh(new THREE.DodecahedronGeometry(0.55, 0), woolMat);
    woolTop.position.set(0, 2.15, 1.45);
    g.add(woolTop);

    [-0.6, 0.6].forEach((x) => {
      const ear = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.22, 0.28), faceMat);
      ear.position.set(x, 1.72, 1.42);
      ear.rotation.z = x < 0 ? 0.35 : -0.35;
      g.add(ear);

      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), eyeWhite);
      eye.position.set(x * 0.48, 1.78, 2.1);
      g.add(eye);
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 6), pupilMat);
      pupil.position.set(x * 0.48, 1.78, 2.2);
      g.add(pupil);
    });

    // 4개 다리
    [[-0.55, 0.7], [0.55, 0.7], [-0.55, -0.7], [0.55, -0.7]].forEach(([x, z]) => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.14, 1.0, 6), faceMat);
      leg.position.set(x, 0.5, z);
      leg.castShadow = true;
      g.add(leg);
    });

    const shockSprite = makeShockSprite();
    g.add(shockSprite);

    return { group: g, shockSprite };
  }

  function buildFloatingSkyIsland(waterfallTex) {
    const g = new THREE.Group();
    const rockMat = new THREE.MeshStandardMaterial({ color: 0x78716c, roughness: 0.9, flatShading: true });
    const darkRock = new THREE.MeshStandardMaterial({ color: 0x57534e, roughness: 0.92, flatShading: true });
    const grassMat = new THREE.MeshStandardMaterial({ color: 0x4ade80, roughness: 0.85, flatShading: true });
    const crystalMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.6, roughness: 0.2
    });

    // 역원뿔형 바위 하부 + 떠 있는 파편 바위들
    const underside = new THREE.Mesh(new THREE.ConeGeometry(22, 28, 9), rockMat);
    underside.rotation.x = Math.PI;
    underside.position.y = -14;
    g.add(underside);

    const subRock = new THREE.Mesh(new THREE.ConeGeometry(13, 18, 7), darkRock);
    subRock.rotation.x = Math.PI;
    subRock.position.set(14, -10, 6);
    g.add(subRock);

    // 하단 신비로운 부유 크리스탈
    const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(3.2, 0), crystalMat);
    crystal.position.set(0, -31, 0);
    g.add(crystal);

    // 상단 초록 잔디 대지
    const topDisk = new THREE.Mesh(new THREE.CylinderGeometry(23, 21.5, 3.6, 12), grassMat);
    topDisk.position.y = 1.6;
    g.add(topDisk);

    // 작은 하늘 정자(동화풍 탑) & 미니 나무들
    const towerBase = new THREE.Mesh(
      new THREE.CylinderGeometry(3.2, 3.6, 8.5, 10),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 })
    );
    towerBase.position.set(-5, 7.5, -4);
    g.add(towerBase);
    const towerRoof = new THREE.Mesh(
      new THREE.ConeGeometry(4.4, 5.2, 10),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.4 })
    );
    towerRoof.position.set(-5, 14.2, -4);
    g.add(towerRoof);

    [[-12, 5], [8, -8], [13, 3], [-2, -13], [3, 11]].forEach(([tx, tz], i) => {
      const tree = buildLowPolyTree(1.1 + (i % 2) * 0.35, i % 2 === 0);
      tree.position.set(tx, 3.2, tz);
      g.add(tree);
    });

    // 하늘섬 절벽에서 아래로 쏟아지는 폭포 물줄기
    const wfMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(9.5, 58),
      new THREE.MeshStandardMaterial({
        map: waterfallTex,
        emissive: 0x38bdf8,
        emissiveIntensity: 0.25,
        transparent: true,
        opacity: 0.9,
        side: THREE.DoubleSide
      })
    );
    wfMesh.position.set(6, -27, 17);
    wfMesh.rotation.y = 0.35;
    g.add(wfMesh);

    // 폭포 하단 물안개 구름 뭉치
    const mistGroup = new THREE.Group();
    const mistMat = new THREE.MeshStandardMaterial({
      color: 0xe0f2fe, transparent: true, opacity: 0.72, roughness: 0.9, flatShading: true
    });
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(3.6 + (i % 3) * 1.1, 1), mistMat);
      puff.position.set(6 + Math.cos(a) * 5.2, -54 + (i % 2) * 1.8, 17 + Math.sin(a) * 4.6);
      mistGroup.add(puff);
    }
    g.add(mistGroup);

    // 주변을 맴도는 작은 부유 바위섬 2개
    [[-34, 6, -12, 7.5], [34, -4, -16, 6.2]].forEach(([sx, sy, sz, sr]) => {
      const mini = new THREE.Group();
      const cone = new THREE.Mesh(new THREE.ConeGeometry(sr, sr * 1.4, 7), rockMat);
      cone.rotation.x = Math.PI;
      cone.position.y = -sr * 0.7;
      mini.add(cone);
      const top = new THREE.Mesh(new THREE.CylinderGeometry(sr * 1.02, sr * 0.95, 1.8, 8), grassMat);
      top.position.y = 0.8;
      mini.add(top);
      mini.position.set(sx, sy, sz);
      g.add(mini);
    });

    return { group: g, crystal, mistGroup };
  }

  function buildRainbowArc() {
    const g = new THREE.Group();
    const colors = [0xef4444, 0xf97316, 0xfacc15, 0x4ade80, 0x38bdf8, 0x6366f1, 0xa855f7];
    colors.forEach((col, i) => {
      const radius = 64 - i * 1.65;
      const arc = new THREE.Mesh(
        new THREE.TorusGeometry(radius, 0.82, 8, 48, Math.PI),
        new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.62 })
      );
      g.add(arc);
    });
    return g;
  }

  function buildSpectator(shirtColor, hatColor, hasFlag = false) {
    const g = new THREE.Group();
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xfed7aa, roughness: 0.7 });
    const shirtMat = new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.7 });
    const hatMat = new THREE.MeshStandardMaterial({ color: hatColor, roughness: 0.6 });

    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.52, 1.15, 8), shirtMat);
    torso.position.y = 0.6;
    torso.castShadow = true;
    g.add(torso);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.42, 8, 8), skinMat);
    head.position.y = 1.5;
    head.castShadow = true;
    g.add(head);

    const hat = new THREE.Mesh(new THREE.ConeGeometry(0.44, 0.55, 8), hatMat);
    hat.position.y = 2.0;
    g.add(hat);

    // 만세 응원하는 양팔
    const armGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.85, 6);
    const leftArm = new THREE.Mesh(armGeo, shirtMat);
    leftArm.position.set(-0.55, 1.25, 0);
    leftArm.rotation.z = 0.65;
    g.add(leftArm);

    const rightArm = new THREE.Mesh(armGeo, shirtMat);
    rightArm.position.set(0.55, 1.25, 0);
    rightArm.rotation.z = -0.65;
    g.add(rightArm);

    if (hasFlag) {
      const pole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.04, 0.04, 1.6, 5),
        new THREE.MeshStandardMaterial({ color: 0xf8fafc })
      );
      pole.position.set(0.85, 1.95, 0);
      g.add(pole);
      const flag = new THREE.Mesh(
        new THREE.PlaneGeometry(0.85, 0.5),
        new THREE.MeshStandardMaterial({ color: hatColor, side: THREE.DoubleSide })
      );
      flag.position.set(1.25, 2.45, 0);
      g.add(flag);
    }
    return g;
  }

  function buildFish(colorHex) {
    const g = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.35, emissive: colorHex, emissiveIntensity: 0.18 });
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.65, 8, 8), mat);
    body.scale.set(0.55, 0.72, 1.45);
    g.add(body);
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.5, 0.85, 4), mat);
    tail.rotation.x = Math.PI / 2;
    tail.position.set(0, 0, -1.15);
    g.add(tail);
    const fin = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.55, 4), mat);
    fin.position.set(0, 0.55, -0.1);
    fin.rotation.x = -0.35;
    g.add(fin);
    return { group: g, tail };
  }

  function buildLilyPad(hasFlower = false) {
    const g = new THREE.Group();
    const pad = new THREE.Mesh(
      new THREE.CylinderGeometry(1.4, 1.4, 0.08, 12, 1, false, 0.25, Math.PI * 1.82),
      new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.8 })
    );
    g.add(pad);
    if (hasFlower) {
      const flower = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.42, 0),
        new THREE.MeshStandardMaterial({ color: 0xf472b6, emissive: 0xec4899, emissiveIntensity: 0.2 })
      );
      flower.position.y = 0.28;
      g.add(flower);
    }
    return g;
  }

  class MeadowCastleTrack {
    constructor(config, registry) {
      this.config = config;
      this.registry = registry;
      this.math = new TrackMath(config, 360);
      this.group = new THREE.Group();
      this.animatedWater = null;
      this.lakeTexture = null;
      this.lakeZone = null;
      this.fishList = [];
      this.spectators = [];
      this.waterfallTex = null;
      this.skyIsland = null;
      this.clouds = [];
      this.balloons = [];
      this.sheepList = [];
      this.solidObstacles = [];
      this.corridorRanges = [];
      this.build();
    }

    build() {
      // 1. 넓은 초원 바닥
      const ground = new THREE.Mesh(
        new THREE.PlaneGeometry(660, 660),
        new THREE.MeshStandardMaterial({ map: ProceduralTextures.grass(), roughness: 0.92 })
      );
      ground.rotation.x = -Math.PI / 2;
      ground.position.y = -0.05;
      ground.receiveShadow = true;
      this.group.add(ground);

      // 2. 4차선 아스팔트 도로 + 노면 지지대 + 출발 게이트
      const road = this.math.buildRoadMesh(ProceduralTextures.asphalt(), { roughness: 0.72 });
      this.group.add(road);
      this.group.add(this.math.buildRoadBankMesh(0x785634, 1.6));
      this.group.add(this.math.buildStartGate(0xf59e0b));

      // 3. 중세 석조 성채 (연속 성벽 + 치성 + 망루 + 대형 본성 + 조약돌 안뜰 + 문루)
      const stoneTex = ProceduralTextures.stoneBrick();
      const stoneMat = new THREE.MeshStandardMaterial({ map: stoneTex, color: 0xd6d3d1, roughness: 0.85 });
      const trimMat = new THREE.MeshStandardMaterial({ color: 0x78716c, roughness: 0.9 });
      const roofMat = new THREE.MeshStandardMaterial({ color: 0xc2410c, roughness: 0.75 });
      const bannerMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, side: THREE.DoubleSide, roughness: 0.6 });

      const [cStart, cEnd] = this.config.zones.castleRange;
      const fIn = this.math.getFrameAt(cStart);
      const fOut = this.math.getFrameAt(cEnd);
      this.group.add(
        this.registry.createWithFallback('landmarks', 'castle_gate', () =>
          buildGrandCastleGate(fIn.pos, fIn.tangent, this.math.roadWidth, stoneMat, trimMat, roofMat, bannerMat)
        )
      );
      this.group.add(buildGrandCastleGate(fOut.pos, fOut.tangent, this.math.roadWidth, stoneMat, trimMat, roofMat, bannerMat));

      // 성 안뜰 조약돌 광장 바닥
      const fMid = this.math.getFrameAt((cStart + cEnd) * 0.5);
      const courtyard = new THREE.Mesh(
        new THREE.CylinderGeometry(42, 42, 0.14, 28),
        new THREE.MeshStandardMaterial({ map: ProceduralTextures.cobblestone(), roughness: 0.88 })
      );
      courtyard.position.set(fMid.pos.x - 14, -0.02, fMid.pos.z + 2);
      courtyard.receiveShadow = true;
      this.group.add(courtyard);

      // 틈새 없이 완벽하게 이어지는 연속 곡선 석조 성벽 + 상단 치성(성가퀴) + 중간 망루
      const wallSegs = 28;
      const wallOffset = this.math.roadWidth * 0.5 + 3.2;
      this.corridorRanges.push({ tStart: cStart, tEnd: cEnd, maxLateral: this.math.roadWidth * 0.5 + 1.3 });
      for (let side of [-1, 1]) {
        const pts = [];
        for (let i = 0; i <= wallSegs; i++) {
          const t = cStart + ((cEnd - cStart) * i) / wallSegs;
          const f = this.math.getFrameAt(t);
          pts.push(f.pos.clone().addScaledVector(f.right, side * wallOffset));
        }
        for (let i = 0; i < wallSegs; i++) {
          const pA = pts[i];
          const pB = pts[i + 1];
          const segLen = pA.distanceTo(pB) + 0.55; // 겹침 여유로 틈새 완벽 제거
          const mid = pA.clone().add(pB).multiplyScalar(0.5);
          const yaw = Math.atan2(pB.x - pA.x, pB.z - pA.z);

          const wall = new THREE.Mesh(new THREE.BoxGeometry(2.4, 7.6, segLen), stoneMat);
          wall.position.set(mid.x, 3.8, mid.z);
          wall.rotation.y = yaw;
          wall.castShadow = true;
          wall.receiveShadow = true;
          this.group.add(wall);

          // 상단 석조 테두리 띠
          const ledge = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.7, segLen), trimMat);
          ledge.position.set(mid.x, 7.75, mid.z);
          ledge.rotation.y = yaw;
          this.group.add(ledge);

          // 성가퀴(치성) 돌 블록
          const merlon = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.3, Math.min(1.8, segLen * 0.52)), trimMat);
          merlon.position.set(mid.x, 8.7, mid.z);
          merlon.rotation.y = yaw;
          this.group.add(merlon);

          // 성벽 물리 충돌 등록 (성 내부에서는 성벽을 뚫고 못 나가게)
          this.solidObstacles.push({ pos: mid.clone(), radius: 2.2, type: 'wall' });
        }

        // 구간 중간에 원형 망루 탑 추가
        [0.33, 0.67].forEach((frac, idx) => {
          const idxPt = Math.floor(frac * wallSegs);
          const tp = pts[idxPt];
          const tower = buildWatchTower(stoneMat, trimMat, roofMat, bannerMat, 14.5, 3.2, side === 1 && idx === 0);
          tower.position.set(tp.x, 0, tp.z);
          this.group.add(tower);
        });
      }

      // 성 외곽 대형 본성(천수각) & 안뜰 중세 천막
      const keepPos = fMid.pos.clone().addScaledVector(fMid.right, -28);
      const keep = buildCastleKeep(stoneMat, trimMat, roofMat, bannerMat);
      keep.position.set(keepPos.x, 0, keepPos.z);
      keep.rotation.y = -0.5;
      this.group.add(keep);

      [0.21, 0.29].forEach((t, idx) => {
        const ft = this.math.getFrameAt(t);
        const tentPos = ft.pos.clone().addScaledVector(ft.right, 22);
        const tent = buildMarketTent(idx === 0 ? 0xdc2626 : 0xd97706);
        tent.position.set(tentPos.x, 0, tentPos.z);
        this.group.add(tent);
      });

      // 4. 호수 & 목조 다리 (t = 0.39 ~ 0.52) — 물결 텍스처 + 모래 테두리 + 연잎 + 헤엄치는 물고기!
      const [bStart, bEnd] = this.config.zones.bridgeRange;
      const lakeCenter = this.math.getFrameAt((bStart + bEnd) * 0.5).pos;
      const lx = lakeCenter.x + 2;
      const lz = lakeCenter.z + 12;
      const lRx = 52 * 1.35;
      const lRz = 52 * 0.92;
      this.lakeZone = { x: lx, z: lz, rx: lRx, rz: lRz };

      // 호수 외곽 모래·자갈 기슭
      const shore = new THREE.Mesh(
        new THREE.CylinderGeometry(54.8, 55.2, 0.18, 36),
        new THREE.MeshStandardMaterial({ color: 0xe7d3a7, roughness: 0.95 })
      );
      shore.position.set(lx, -0.12, lz);
      shore.scale.set(1.35, 1, 0.92);
      this.group.add(shore);

      // 깊은 호수 바닥
      const lakeBed = new THREE.Mesh(
        new THREE.CylinderGeometry(51.2, 51.2, 0.2, 36),
        new THREE.MeshStandardMaterial({ color: 0x0c4a6e, roughness: 0.9 })
      );
      lakeBed.position.set(lx, -1.65, lz);
      lakeBed.scale.set(1.35, 1, 0.92);
      this.group.add(lakeBed);

      // 투명하게 일렁이는 호수 수면
      this.lakeTexture = ProceduralTextures.lakeWater();
      const lake = new THREE.Mesh(
        new THREE.CylinderGeometry(52, 52, 0.25, 36),
        new THREE.MeshStandardMaterial({
          map: this.lakeTexture,
          color: 0x67e8f9,
          emissive: 0x0e7490,
          emissiveIntensity: 0.14,
          roughness: 0.12,
          metalness: 0.28,
          transparent: true,
          opacity: 0.86
        })
      );
      lake.position.set(lx, -0.1, lz);
      lake.scale.set(1.35, 1, 0.92);
      this.group.add(lake);
      this.animatedWater = lake;

      // 연잎 & 연꽃 배치
      const lilyOffsets = [
        [-28, 16, true], [-22, 22, false], [26, 20, true], [32, 12, false],
        [-34, -18, false], [18, -24, true], [-8, 28, false]
      ];
      lilyOffsets.forEach(([ox, oz, fl], i) => {
        const px = lx + ox;
        const pz = lz + oz;
        if (this.math.getClosestPoint(px, pz).dist > this.math.roadWidth * 0.6) {
          const lp = buildLilyPad(fl);
          lp.position.set(px, 0.06, pz);
          lp.rotation.y = i * 1.1;
          this.group.add(lp);
        }
      });

      // 호수 속을 헤엄치는 물고기 8마리
      const fishColors = [0xf97316, 0xfacc15, 0xfb7185, 0x38bdf8, 0xf97316, 0xfde047, 0xf43f5e, 0xfb923c];
      for (let i = 0; i < 8; i++) {
        const fObj = buildFish(fishColors[i]);
        this.group.add(fObj.group);
        this.fishList.push({
          group: fObj.group,
          tail: fObj.tail,
          cx: lx + (i % 2 === 0 ? -18 : 18) + (i - 3.5) * 4,
          cz: lz + (i < 4 ? 14 : -14),
          rx: 8 + (i % 3) * 4.5,
          rz: 6 + ((i + 1) % 3) * 3.5,
          speed: 0.65 + (i % 4) * 0.22,
          phase: i * 0.95,
          jumpPhase: i * 1.7
        });
      }

      // 디테일한 연속 곡선 나무 다리 (나뭇결 판자 텍스처 + 측면 거더 + 2단 난간 + 랜턴 기둥 + 수중 교각)
      const bSteps = 32;
      const bHalfW = this.math.roadWidth * 0.5 + 0.8;
      const bPos = [];
      const bUv = [];
      const bIdx = [];
      const postFrames = [];

      for (let i = 0; i <= bSteps; i++) {
        const t = bStart + ((bEnd - bStart) * i) / bSteps;
        const f = this.math.getFrameAt(t);
        postFrames.push(f);
        const lp = f.pos.clone().addScaledVector(f.right, -bHalfW);
        const rp = f.pos.clone().addScaledVector(f.right, bHalfW);
        bPos.push(lp.x, lp.y + 0.22, lp.z);
        bPos.push(rp.x, rp.y + 0.22, rp.z);
        const v = i / bSteps;
        bUv.push(0, v, 1, v);
      }
      for (let i = 0; i < bSteps; i++) {
        const a = i * 2, b = a + 1, c = a + 2, d = a + 3;
        bIdx.push(a, b, c, b, d, c);
      }
      const deckGeo = new THREE.BufferGeometry();
      deckGeo.setAttribute('position', new THREE.Float32BufferAttribute(bPos, 3));
      deckGeo.setAttribute('uv', new THREE.Float32BufferAttribute(bUv, 2));
      deckGeo.setIndex(bIdx);
      deckGeo.computeVertexNormals();
      const deckMesh = new THREE.Mesh(
        deckGeo,
        new THREE.MeshStandardMaterial({
          map: ProceduralTextures.woodPlanks(),
          roughness: 0.78,
          side: THREE.DoubleSide
        })
      );
      deckMesh.receiveShadow = true;
      this.group.add(deckMesh);

      const timberDark = new THREE.MeshStandardMaterial({ color: 0x5c3415, roughness: 0.88 });
      const timberMid = new THREE.MeshStandardMaterial({ color: 0x7c4a21, roughness: 0.85 });
      const lanternGlow = new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 0.95 });

      for (let i = 0; i <= bSteps; i++) {
        const f = postFrames[i];
        // 기둥 & 수중 교각 + 상단 랜턴
        if (i % 3 === 0 || i === bSteps) {
          [-1, 1].forEach((side) => {
            const p = f.pos.clone().addScaledVector(f.right, side * (bHalfW + 0.15));
            // 수중까지 내려가는 튼튼한 통나무 교각 기둥
            const piling = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.5, 4.2, 8), timberDark);
            piling.position.set(p.x, f.pos.y - 0.1, p.z);
            piling.castShadow = true;
            this.group.add(piling);

            // 기둥 꼭대기 목재 캡 & 6칸마다 따뜻한 랜턴
            if (i % 6 === 0) {
              const lantern = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.72, 0.58), lanternGlow);
              lantern.position.set(p.x, f.pos.y + 2.35, p.z);
              this.group.add(lantern);
              const cap = new THREE.Mesh(new THREE.ConeGeometry(0.55, 0.45, 4), timberDark);
              cap.position.set(p.x, f.pos.y + 2.9, p.z);
              cap.rotation.y = Math.PI / 4;
              this.group.add(cap);
            }
          });
        }

        // 연속 측면 목재 들보 + 2단 난간 가로대
        if (i < bSteps) {
          const fNext = postFrames[i + 1];
          [-1, 1].forEach((side) => {
            const pA = f.pos.clone().addScaledVector(f.right, side * (bHalfW + 0.15));
            const pB = fNext.pos.clone().addScaledVector(fNext.right, side * (bHalfW + 0.15));
            const segLen = pA.distanceTo(pB) + 0.15;
            const mid = pA.clone().add(pB).multiplyScalar(0.5);
            const yaw = Math.atan2(pB.x - pA.x, pB.z - pA.z);

            // 다리 측면 두꺼운 목재 거더
            const beam = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.65, segLen), timberDark);
            beam.position.set(mid.x, mid.y + 0.02, mid.z);
            beam.rotation.y = yaw;
            this.group.add(beam);

            // 낮은 2단 나무 난간 (시각적 디테일)
            [0.85, 1.55].forEach((ry) => {
              const rail = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.2, segLen), timberMid);
              rail.position.set(mid.x, mid.y + ry, mid.z);
              rail.rotation.y = yaw;
              this.group.add(rail);
            });
          });
        }
      }

      // 5. 출발선 옆 관중석
      const f0 = this.math.getFrameAt(0.02);
      const stand = new THREE.Group();
      stand.position.copy(f0.pos).addScaledVector(f0.right, -18);
      stand.rotation.y = Math.atan2(f0.tangent.x, f0.tangent.z);
      for (let row = 0; row < 3; row++) {
        const step = new THREE.Mesh(
          new THREE.BoxGeometry(2.4, 0.95, 16),
          new THREE.MeshStandardMaterial({ color: row % 2 ? 0xe2e8f0 : 0xcbd5e1, roughness: 0.7 })
        );
        step.position.set(-row * 2.0, 0.48 + row * 0.85, 0);
        step.castShadow = true;
        stand.add(step);
      }
      this.group.add(stand);

      // 5-B. 다리 건넌 뒤 코너 가로지르기 편법 방지 언덕 + 응원 관중 (빨간 선 표시 영역)
      const hillMat = new THREE.MeshStandardMaterial({ color: 0x4da63d, roughness: 0.9, flatShading: true });
      const hillTopMat = new THREE.MeshStandardMaterial({ color: 0x65c452, roughness: 0.88, flatShading: true });
      const rockMat = new THREE.MeshStandardMaterial({ color: 0x78716c, roughness: 0.92, flatShading: true });
      const hillMounds = [
        { x: -12, z: 36, r: 15.5, h: 6.2 },
        { x: -34, z: 43, r: 14.5, h: 6.8 },
        { x: -56, z: 52, r: 13.5, h: 6.0 },
        { x: -75, z: 60, r: 11.5, h: 5.0 }
      ];
      const shirtColors = [0xef4444, 0x3b82f6, 0xf59e0b, 0xec4899, 0x8b5cf6, 0x10b981, 0xf97316];
      const hatColors   = [0xfef08a, 0x38bdf8, 0xfb7185, 0xffffff, 0x4ade80];

      hillMounds.forEach((m, mi) => {
        // 도로 침범 여부를 확인해 안전한 반경으로 조정
        const cl = this.math.getClosestPoint(m.x, m.z);
        const safeR = Math.min(m.r, Math.max(5.5, cl.dist - this.math.roadWidth * 0.5 - 2.2));
        if (safeR < 5.5) return;

        // 1단 바위 기단 (올라갈 수 없는 절벽 느낌)
        const baseRock = new THREE.Mesh(
          new THREE.CylinderGeometry(safeR * 0.92, safeR * 1.04, m.h * 0.45, 12),
          rockMat
        );
        baseRock.position.set(m.x, m.h * 0.22, m.z);
        baseRock.castShadow = true;
        baseRock.receiveShadow = true;
        this.group.add(baseRock);

        // 2단 초록 잔디 언덕 몸체
        const midHill = new THREE.Mesh(
          new THREE.CylinderGeometry(safeR * 0.72, safeR * 0.93, m.h * 0.55, 12),
          hillMat
        );
        midHill.position.set(m.x, m.h * 0.72, m.z);
        midHill.castShadow = true;
        midHill.receiveShadow = true;
        this.group.add(midHill);

        // 평평한 언덕 정상 잔디
        const topCap = new THREE.Mesh(
          new THREE.CylinderGeometry(safeR * 0.71, safeR * 0.72, 0.35, 12),
          hillTopMat
        );
        topCap.position.set(m.x, m.h + 0.12, m.z);
        topCap.receiveShadow = true;
        this.group.add(topCap);

        // 카트가 언덕을 절대 넘어가지 못하도록 실체 충돌 등록
        this.solidObstacles.push({ pos: new THREE.Vector3(m.x, 0, m.z), radius: safeR * 0.98, type: 'hill' });

        // 언덕 위 응원 관중 배치 (각 언덕 봉우리마다 6명씩 총 24명!)
        const count = 6;
        for (let k = 0; k < count; k++) {
          const ang = (k / count) * Math.PI * 2 + mi * 0.5;
          const dist = safeR * (0.28 + (k % 2) * 0.26);
          const sx = m.x + Math.cos(ang) * dist;
          const sz = m.z + Math.sin(ang) * dist;
          const spec = buildSpectator(
            shirtColors[(mi * 3 + k) % shirtColors.length],
            hatColors[(mi + k) % hatColors.length],
            k % 2 === 0
          );
          spec.position.set(sx, m.h + 0.28, sz);
          spec.rotation.y = Math.atan2(0 - sx, 80 - sz);
          this.group.add(spec);
          this.spectators.push({ mesh: spec, baseY: m.h + 0.28, phase: mi * 1.3 + k * 0.85 });
        }

        // 중앙 언덕 위에 응원 천막 추가
        if (mi === 1) {
          const tent = buildMarketTent(0x3b82f6);
          tent.position.set(m.x, m.h + 0.28, m.z);
          this.group.add(tent);
        }
      });

      // 6. 코너 안쪽 풀밭에 귀여운 양 떼 배치 (충돌 시 깜짝 놀라며 카트 차단!)
      const sheepSpecs = [
        // 상단 코너 안쪽 풀밭
        { t: 0.06, lat: 17.5 }, { t: 0.09, lat: 19.0 }, { t: 0.12, lat: 16.5 },
        // 좌하단 헤어핀 안쪽 풀밭
        { t: 0.58, lat: 16.0 }, { t: 0.62, lat: 18.0 }, { t: 0.66, lat: 16.5 }, { t: 0.70, lat: 17.5 },
        // 좌측 시케인 안쪽 코너 풀밭 (숏컷 방지 + 재미 요소)
        { t: 0.77, lat: -16.5 }, { t: 0.80, lat: -18.0 }, { t: 0.83, lat: -16.0 },
        { t: 0.87, lat: 16.5 },  { t: 0.90, lat: 18.0 },  { t: 0.93, lat: 16.5 },
        // 출발선 직전 코너 (빨간 원 편법 지름길 차단용 양 떼 추가!)
        { t: 0.955, lat: 14.5 },
        { t: 0.970, lat: 17.0 },
        { t: 0.978, lat: 21.0 },
        { t: 0.990, lat: 15.2 },
        { t: 0.012, lat: 15.8 }
      ];
      sheepSpecs.forEach((sp, idx) => {
        const f = this.math.getFrameAt(sp.t);
        const pos = f.pos.clone().addScaledVector(f.right, sp.lat);
        // 도로 위에 겹치지 않을 때만 배치
        const cl = this.math.getClosestPoint(pos.x, pos.z);
        if (cl.dist > this.math.roadWidth * 0.5 + 2.2) {
          const built = buildSheep();
          built.group.position.set(pos.x, 0, pos.z);
          built.group.rotation.y = (idx * 1.37) % (Math.PI * 2);
          this.group.add(built.group);
          const sheepObj = {
            mesh: built.group,
            shockSprite: built.shockSprite,
            pos: pos.clone(),
            baseYaw: built.group.rotation.y,
            radius: 2.2,
            shockTimer: 0,
            phase: idx * 0.9
          };
          this.sheepList.push(sheepObj);
          this.solidObstacles.push({ pos: sheepObj.pos, radius: 2.3, type: 'sheep', ref: sheepObj });
        }
      });

      // 7. 주변 나무 배치
      const seedPositions = [
        [-24, -30], [16, -22], [32, 19], [-11, 16], [-78, 16], [-132, 54],
        [-134, 98], [-90, 128], [-30, 118], [118, -60], [142, 6], [132, 66],
        [-112, -66], [-44, -112], [32, -108], [92, -98], [-122, -14], [6, -46]
      ];
      seedPositions.forEach(([x, z], idx) => {
        const closest = this.math.getClosestPoint(x, z);
        if (closest.dist > this.math.roadWidth * 0.85) {
          const tree = buildLowPolyTree(1.0 + (idx % 3) * 0.25, idx % 2 === 0);
          tree.position.set(x, 0, z);
          this.group.add(tree);
        }
      });

      // 8. 하늘 구름 & 형형색색 열기구
      const cloudCoords = [
        [-120, 56, -90, 1.5], [-40, 64, -120, 1.8], [75, 58, -110, 1.6],
        [145, 62, -20, 1.7], [110, 54, 95, 1.5], [-20, 66, 125, 1.9],
        [-140, 58, 60, 1.6], [10, 62, -15, 1.4], [-90, 52, 10, 1.3]
      ];
      cloudCoords.forEach(([x, y, z, sc], i) => {
        const c = buildCloud(sc);
        c.position.set(x, y, z);
        this.group.add(c);
        this.clouds.push({ mesh: c, speed: 1.4 + (i % 3) * 0.6 });
      });

      const balloonSpecs = [
        { x: 65,  y: 34, z: -55, c1: 0xef4444, c2: 0xfef08a, phase: 0.0 },
        { x: -75, y: 38, z: -45, c1: 0x3b82f6, c2: 0xf8fafc, phase: 1.6 },
        { x: 35,  y: 32, z:  85, c1: 0xec4899, c2: 0xfde047, phase: 3.1 },
        { x: -95, y: 36, z:  65, c1: 0x10b981, c2: 0xfb923c, phase: 4.5 }
      ];
      balloonSpecs.forEach((b) => {
        const mesh = buildHotAirBalloon(b.c1, b.c2);
        mesh.position.set(b.x, b.y, b.z);
        this.group.add(mesh);
        this.balloons.push({ mesh, baseY: b.y, baseX: b.x, baseZ: b.z, phase: b.phase });
      });

      // 9. 기믹 & 물음표 상자
      const built = this.math.buildGimmicksAndItems(this.group);
      this.gimmickColliders = built.gimmickColliders;
      this.itemBoxes = built.itemBoxes;

      // 10. 중앙 풀밭(빨간 선 표시 영역) 강력한 늪지 진흙지대 6곳 + 추가 양 떼 8마리 (가로지르기 편법 차단)
      const swampSpots = [
        { x: -24, z: -38, r: 9.2 },
        { x:   4, z: -36, r: 9.5 },
        { x:  22, z: -20, r: 8.8 },
        { x: -16, z: -14, r: 9.8 },
        { x:   8, z:  -4, r: 9.2 },
        { x: -28, z:   6, r: 8.4 }
      ];
      const swampMatBase = ProceduralTextures.mudPuddle();
      const clodDarkMat = new THREE.MeshStandardMaterial({ color: 0x3b200d, roughness: 0.95, flatShading: true });
      const bubbleMat = new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.45, metalness: 0.15 });

      swampSpots.forEach((sp) => {
        if (this.math.getClosestPoint(sp.x, sp.z).dist < this.math.roadWidth * 0.5 + sp.r * 0.55) return;
        const mg = new THREE.Group();
        mg.position.set(sp.x, 0.06, sp.z);
        const plane = new THREE.Mesh(
          new THREE.PlaneGeometry(sp.r * 2.4, sp.r * 2.1),
          new THREE.MeshStandardMaterial({
            map: swampMatBase,
            color: 0x6e4726,
            transparent: true,
            roughness: 0.65,
            depthWrite: false
          })
        );
        plane.rotation.x = -Math.PI / 2;
        mg.add(plane);

        // 깊은 늪지 느낌의 진흙 거품·덩어리
        for (let c = 0; c < 7; c++) {
          const ang = (c / 7) * Math.PI * 2 + 0.3;
          const d = sp.r * (0.25 + (c % 3) * 0.25);
          const mesh = new THREE.Mesh(
            new THREE.SphereGeometry(0.45 + (c % 3) * 0.18, 7, 6),
            c % 2 === 0 ? bubbleMat : clodDarkMat
          );
          mesh.scale.set(1.2, 0.55, 1.0);
          mesh.position.set(Math.cos(ang) * d, 0.12, Math.sin(ang) * d);
          mg.add(mesh);
        }
        this.group.add(mg);
        this.gimmickColliders.push({ type: 'deep_mud', pos: new THREE.Vector3(sp.x, 0, sp.z), radius: sp.r * 0.95 });
      });

      const extraFieldSheep = [
        [-34, -44], [-10, -48], [16, -44], [28, -32],
        [-30, -24], [ -2, -24], [18,  -8], [-8,  10]
      ];
      extraFieldSheep.forEach(([sx, sz], idx) => {
        if (this.math.getClosestPoint(sx, sz).dist > this.math.roadWidth * 0.5 + 3.0) {
          const builtS = buildSheep();
          builtS.group.position.set(sx, 0, sz);
          builtS.group.rotation.y = (idx * 1.15) % (Math.PI * 2);
          this.group.add(builtS.group);
          const sheepObj = {
            mesh: builtS.group,
            shockSprite: builtS.shockSprite,
            pos: new THREE.Vector3(sx, 0, sz),
            baseYaw: builtS.group.rotation.y,
            radius: 2.2,
            shockTimer: 0,
            phase: idx * 0.75 + 2.0
          };
          this.sheepList.push(sheepObj);
          this.solidObstacles.push({ pos: sheepObj.pos, radius: 2.3, type: 'sheep', ref: sheepObj });
        }
      });

      // 11. 나무다리 정면·좌측 하늘에 환상적인 하늘섬 + 폭포 + 7색 무지개 배경!
      this.waterfallTex = ProceduralTextures.waterfall();
      this.skyIsland = buildFloatingSkyIsland(this.waterfallTex);
      this.skyIsland.group.position.set(-108, 56, 152);
      this.skyIsland.group.rotation.y = 0.65;
      this.group.add(this.skyIsland.group);

      const rainbow = buildRainbowArc();
      rainbow.position.set(-55, -2, 162);
      rainbow.rotation.y = 0.42;
      this.group.add(rainbow);
    }

    isInLake(x, z, closest) {
      if (!this.lakeZone) return false;
      const dx = (x - this.lakeZone.x) / this.lakeZone.rx;
      const dz = (z - this.lakeZone.z) / this.lakeZone.rz;
      const insideEllipse = (dx * dx + dz * dz) < 0.95;
      const offBridge = Math.abs(closest.lateral) > (this.math.roadWidth * 0.5 + 0.5);
      return insideEllipse && offBridge;
    }

    triggerSheepShock(sheep) {
      sheep.shockTimer = 1.4;
      sheep.shockSprite.visible = true;
    }

    update(dt, elapsed) {
      if (this.animatedWater) {
        this.animatedWater.position.y = -0.1 + Math.sin(elapsed * 2.2) * 0.03;
      }
      if (this.lakeTexture) {
        this.lakeTexture.offset.x = (elapsed * 0.035) % 1;
        this.lakeTexture.offset.y = (elapsed * 0.022) % 1;
      }
      const bridgeClearDist = this.math.roadWidth * 0.5 + 3.8;
      this.fishList.forEach((f) => {
        const a = elapsed * f.speed + f.phase;
        const nx = f.cx + Math.cos(a) * f.rx;
        const nz = f.cz + Math.sin(a) * f.rz;
        const vx = -Math.sin(a) * f.rx;
        const vz = Math.cos(a) * f.rz;
        const nearBridge = this.math.getClosestPoint(nx, nz).dist < bridgeClearDist;
        const hopCycle = Math.sin(elapsed * 1.4 + f.jumpPhase);
        const hopY = (!nearBridge && hopCycle > 0.86) ? (hopCycle - 0.86) * 14.0 : 0;
        // 다리 아래를 지날 때는 깊게 잠수해 지느러미가 다리를 뚫지 않도록 차단
        const baseY = nearBridge ? -1.45 : -0.42;
        f.group.visible = !nearBridge;
        f.group.position.set(nx, baseY + hopY, nz);
        f.group.rotation.y = Math.atan2(vx, vz);
        f.tail.rotation.y = Math.sin(elapsed * 12 + f.phase) * 0.45;
      });
      // 언덕 위 관중 응원 점프 애니메이션
      this.spectators.forEach((sp) => {
        sp.mesh.position.y = sp.baseY + Math.abs(Math.sin(elapsed * 4.2 + sp.phase)) * 0.55;
      });
      // 하늘섬 부유 & 폭포 흐름 애니메이션
      if (this.waterfallTex) {
        this.waterfallTex.offset.y = (elapsed * 0.85) % 1;
      }
      if (this.skyIsland) {
        this.skyIsland.group.position.y = 56 + Math.sin(elapsed * 0.65) * 2.2;
        if (this.skyIsland.crystal) this.skyIsland.crystal.rotation.y += dt * 1.4;
        if (this.skyIsland.mistGroup) {
          const sPulse = 0.94 + Math.sin(elapsed * 2.4) * 0.08;
          this.skyIsland.mistGroup.scale.set(sPulse, 1, sPulse);
        }
      }
      this.clouds.forEach((c) => {
        c.mesh.position.x += c.speed * dt;
        if (c.mesh.position.x > 220) c.mesh.position.x = -220;
      });
      this.balloons.forEach((b) => {
        b.mesh.position.y = b.baseY + Math.sin(elapsed * 0.9 + b.phase) * 3.2;
        b.mesh.position.x = b.baseX + Math.cos(elapsed * 0.25 + b.phase) * 5.0;
        b.mesh.rotation.y = Math.sin(elapsed * 0.4 + b.phase) * 0.35;
      });
      // 양 애니메이션 (평소 풀 뜯기 / 충돌 시 깜짝 놀라며 점프 + 흔들림!)
      this.sheepList.forEach((sh) => {
        if (sh.shockTimer > 0) {
          sh.shockTimer = Math.max(0, sh.shockTimer - dt);
          const progress = 1 - sh.shockTimer / 1.4;
          const jump = Math.abs(Math.sin(progress * Math.PI * 3)) * 2.4 * (1 - progress * 0.5);
          sh.mesh.position.y = jump;
          sh.mesh.rotation.y = sh.baseYaw + Math.sin(progress * Math.PI * 8) * 0.7;
          sh.mesh.rotation.z = Math.sin(progress * Math.PI * 10) * 0.25;
          if (sh.shockTimer === 0) {
            sh.mesh.position.y = 0;
            sh.mesh.rotation.z = 0;
            sh.mesh.rotation.y = sh.baseYaw;
            sh.shockSprite.visible = false;
          }
        } else {
          sh.mesh.position.y = Math.abs(Math.sin(elapsed * 1.4 + sh.phase)) * 0.08;
        }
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

  global.MeadowCastleTrack = MeadowCastleTrack;
})(window);
