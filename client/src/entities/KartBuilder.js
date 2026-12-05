// 레퍼런스 기반 초고디테일 7종 카트(Extrude/Tube/Lathe 곡면 조형) + 4종 타이어 + 자유 도색 + 반투명 닉네임
(function (global) {
  function makeNameSprite(text, accentHex = '#2dd4bf') {
    const c = document.createElement('canvas');
    c.width = 216;
    c.height = 64;
    const ctx = c.getContext('2d');
    ctx.fillStyle = 'rgba(11, 16, 27, 0.42)';
    ctx.beginPath();
    ctx.roundRect(10, 10, 196, 44, 22);
    ctx.fill();
    ctx.strokeStyle = accentHex;
    ctx.globalAlpha = 0.72;
    ctx.lineWidth = 3.5;
    ctx.stroke();
    ctx.globalAlpha = 0.94;
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 26px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const label = (text || '플레이어').slice(0, 8);
    ctx.fillText(label, 108, 33);

    const tex = new THREE.CanvasTexture(c);
    const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, opacity: 0.88, depthWrite: false });
    const sprite = new THREE.Sprite(mat);
    sprite.scale.set(2.75, 0.86, 1);
    sprite.position.set(0, 3.25, 0);
    return sprite;
  }

  function makeTube(pts, radius, mat, tubularSegs = 20, radialSegs = 8) {
    const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p[0], p[1], p[2])));
    const geo = new THREE.TubeGeometry(curve, tubularSegs, radius, radialSegs, false);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true;
    return mesh;
  }

  function extrudeProfile(shape, depth, bevel = 0.08, mat) {
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth,
      bevelEnabled: bevel > 0,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: 3,
      curveSegments: 14
    });
    // X축을 폭(depth), Z축을 전후, Y축을 상하로 맞추기 위해 중심 정렬 후 회전
    geo.translate(0, 0, -depth * 0.5);
    geo.rotateY(-Math.PI / 2);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }

  function buildWheelMesh(tireId) {
    const g = new THREE.Group();
    const isBig = tireId === 'offroad';
    const radius = isBig ? 0.58 : 0.46;
    const width = isBig ? 0.52 : 0.4;

    const rubberGeo = new THREE.CylinderGeometry(radius, radius, width, 18);
    rubberGeo.rotateZ(Math.PI / 2);
    const rubberMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.85 });
    const tire = new THREE.Mesh(rubberGeo, rubberMat);
    tire.castShadow = true;
    g.add(tire);

    // 입체 5스포크 알로이 휠 림
    const rimColor = tireId === 'neon' ? 0x2dd4bf : (tireId === 'spike' ? 0x94a3b8 : 0xe2e8f0);
    const rimMat = new THREE.MeshStandardMaterial({
      color: rimColor,
      emissive: tireId === 'neon' ? 0x14b8a6 : 0x000000,
      emissiveIntensity: tireId === 'neon' ? 0.9 : 0,
      metalness: 0.72,
      roughness: 0.2
    });
    const innerRim = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 0.62, radius * 0.62, width + 0.02, 14).rotateZ(Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 })
    );
    g.add(innerRim);

    const outerRing = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.6, 0.045, 6, 18), rimMat);
    outerRing.rotation.y = Math.PI / 2;
    outerRing.position.x = width * 0.5 + 0.01;
    g.add(outerRing);
    const outerRing2 = outerRing.clone();
    outerRing2.position.x = -(width * 0.5 + 0.01);
    g.add(outerRing2);

    // 5개 휠 스포크
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(width + 0.05, 0.07, radius * 1.12), rimMat);
      spoke.rotation.x = a;
      g.add(spoke);
    }

    if (tireId === 'spike') {
      const studMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, metalness: 0.85, roughness: 0.2 });
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        const stud = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.16, 4), studMat);
        stud.position.set(0, Math.cos(a) * (radius + 0.04), Math.sin(a) * (radius + 0.04));
        stud.rotation.x = a;
        g.add(stud);
      }
    } else if (tireId === 'neon') {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(radius * 0.82, 0.05, 6, 18),
        new THREE.MeshBasicMaterial({ color: 0x5eead4 })
      );
      ring.rotation.y = Math.PI / 2;
      ring.position.x = width * 0.5 + 0.03;
      g.add(ring);
      const ring2 = ring.clone();
      ring2.position.x = -(width * 0.5 + 0.03);
      g.add(ring2);
    }
    return g;
  }

  function addRacingDriver(g, xOff, yOff, zOff, helmetColor = 0x38bdf8) {
    const suitMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.6 });
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.52, 10), suitMat);
    torso.position.set(xOff, yOff + 0.32, zOff);
    g.add(torso);

    const helmet = new THREE.Mesh(
      new THREE.SphereGeometry(0.38, 16, 14),
      new THREE.MeshStandardMaterial({ color: helmetColor, roughness: 0.18, metalness: 0.28 })
    );
    helmet.position.set(xOff, yOff + 0.78, zOff);
    helmet.castShadow = true;
    g.add(helmet);

    // 헬멧 스트라이프 & 미러 바이저
    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.42, 0.68),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3 })
    );
    stripe.position.set(xOff, yOff + 0.86, zOff - 0.04);
    g.add(stripe);

    const visor = new THREE.Mesh(
      new THREE.CylinderGeometry(0.385, 0.385, 0.2, 14, 1, true, -0.75, 1.5),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.05, metalness: 0.9, side: THREE.DoubleSide })
    );
    visor.position.set(xOff, yOff + 0.78, zOff + 0.02);
    g.add(visor);
  }

  function buildSnowflakeDecal(mat) {
    const g = new THREE.Group();
    for (let i = 0; i < 3; i++) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.56, 0.09), mat);
      bar.rotation.x = (i / 3) * Math.PI;
      g.add(bar);
    }
    return g;
  }

  function buildBodyMesh(bodyId, paintHex) {
    const g = new THREE.Group();
    const bodyMat = new THREE.MeshStandardMaterial({ color: paintHex, roughness: 0.22, metalness: 0.34 });
    const carbonMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.48, metalness: 0.35 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7 });
    const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.12, metalness: 0.9 });
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xb45309, emissiveIntensity: 0.18, metalness: 0.75, roughness: 0.22 });
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0x7dd3fc, emissive: 0x0284c7, emissiveIntensity: 0.18, roughness: 0.06, metalness: 0.4, transparent: true, opacity: 0.56
    });
    const headLightMat = new THREE.MeshStandardMaterial({ color: 0xfef9c3, emissive: 0xfef08a, emissiveIntensity: 0.95 });
    const tailLightMat = new THREE.MeshStandardMaterial({ color: 0xff2244, emissive: 0xef4444, emissiveIntensity: 0.95 });

    if (bodyId === 'classic') {
      // === 1. 클래식 레이서 (F1 포뮬러 오픈휠 레이서 — image_94965b) ===
      // 유선형 경사 F1 모노코크 & 노즈콘 (ExtrudeGeometry 측면 윤곽)
      const f1Shape = new THREE.Shape();
      f1Shape.moveTo(-1.75, 0.24);
      f1Shape.lineTo(2.45, 0.24);
      f1Shape.quadraticCurveTo(2.65, 0.32, 2.38, 0.44);
      f1Shape.lineTo(0.85, 0.88);
      f1Shape.lineTo(-0.05, 0.92);
      f1Shape.lineTo(-0.35, 1.56); // 운전석 뒤 에어박스
      f1Shape.lineTo(-0.85, 1.48);
      f1Shape.lineTo(-1.78, 0.86);
      f1Shape.closePath();
      g.add(extrudeProfile(f1Shape, 0.82, 0.08, bodyMat));

      // 카본 플로어 언더트레이
      const floor = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.08, 3.15), carbonMat);
      floor.position.set(0, 0.22, -0.15);
      g.add(floor);

      // 좌우 볼륨감 있는 F1 사이드포드 + 흡기구
      [-0.68, 0.68].forEach((x) => {
        const pod = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.52, 1.85), bodyMat);
        pod.position.set(x, 0.54, -0.42);
        pod.castShadow = true;
        g.add(pod);
        const intake = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.36, 0.12), carbonMat);
        intake.position.set(x, 0.56, 0.52);
        g.add(intake);
      });

      // 다단 곡면 프론트 윙 + 좌우 엔드플레이트 + 화이트 에어로 플랩
      const fWingMain = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.08, 0.52), bodyMat);
      fWingMain.position.set(0, 0.26, 2.32);
      g.add(fWingMain);
      const fWingFlap = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.06, 0.24), whiteMat);
      fWingFlap.position.set(0, 0.36, 2.18);
      fWingFlap.rotation.x = 0.24;
      g.add(fWingFlap);
      [-1.18, 1.18].forEach((x) => {
        const ep = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.34, 0.62), bodyMat);
        ep.position.set(x, 0.38, 2.28);
        g.add(ep);
      });

      // 노출형 더블 위시본 서스펜션 암 (전/후 좌우)
      [-1, 1].forEach((s) => {
        g.add(makeTube([[s * 0.38, 0.62, 1.38], [s * 1.12, 0.46, 1.26]], 0.04, carbonMat, 6, 6));
        g.add(makeTube([[s * 0.38, 0.36, 1.48], [s * 1.12, 0.44, 1.26]], 0.04, carbonMat, 6, 6));
        g.add(makeTube([[s * 0.42, 0.58, -1.15], [s * 1.14, 0.46, -1.12]], 0.045, carbonMat, 6, 6));
      });

      // 상단 에어박스 흡기구 + T-카메라 + 대형 F1 리어 윙
      const airIntake = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.26, 10).rotateX(Math.PI / 2), carbonMat);
      airIntake.position.set(0, 1.44, -0.35);
      g.add(airIntake);
      const tCamStem = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.26, 0.14), carbonMat);
      tCamStem.position.set(0, 1.72, -0.45);
      g.add(tCamStem);
      const tCamBar = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.07, 0.12), carbonMat);
      tCamBar.position.set(0, 1.85, -0.45);
      g.add(tCamBar);

      const rWingLow = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.09, 0.56), whiteMat);
      rWingLow.position.set(0, 1.36, -1.68);
      g.add(rWingLow);
      const rWingTop = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.09, 0.36), bodyMat);
      rWingTop.position.set(0, 1.54, -1.82);
      rWingTop.rotation.x = 0.28;
      g.add(rWingTop);
      [-0.98, 0.98].forEach((x) => {
        const rep = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.72, 0.75), bodyMat);
        rep.position.set(x, 1.32, -1.72);
        g.add(rep);
      });
      // F1 후면 레인 라이트
      const rainLight = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.24, 0.1), tailLightMat);
      rainLight.position.set(0, 0.48, -1.84);
      g.add(rainLight);

      addRacingDriver(g, 0, 0.64, 0.14, 0x2dd4bf);

    } else if (bodyId === 'turbo') {
      // === 2. 터보 스포츠 (투톤 카본·슈퍼카 컨버터블 — 강렬한 대비와 입체 디테일) ===
      const gtShape = new THREE.Shape();
      gtShape.moveTo(-1.82, 0.30);
      gtShape.lineTo(2.05, 0.28);
      gtShape.quadraticCurveTo(2.26, 0.44, 2.0, 0.68);
      gtShape.quadraticCurveTo(1.22, 0.92, 0.52, 0.96);
      gtShape.lineTo(-0.82, 0.94);
      gtShape.quadraticCurveTo(-1.45, 1.04, -1.86, 0.90);
      gtShape.lineTo(-1.90, 0.45);
      gtShape.closePath();
      g.add(extrudeProfile(gtShape, 1.84, 0.1, bodyMat));

      // 하부 카본 프론트 스플리터 & 사이드 스커트 & 리어 디퓨저 (투톤 대비!)
      const splitter = new THREE.Mesh(new THREE.BoxGeometry(2.06, 0.1, 0.65), carbonMat);
      splitter.position.set(0, 0.24, 2.02);
      g.add(splitter);
      [-0.98, 0.98].forEach((x) => {
        const skirt = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.16, 2.35), carbonMat);
        skirt.position.set(x, 0.28, 0.05);
        g.add(skirt);
        // 측면 에어로 에어덕트(검정 대비 패널)
        const vent = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.28, 0.95), carbonMat);
        vent.position.set(x * 1.01, 0.66, 0.12);
        g.add(vent);
        const ventTrim = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.05, 0.82), chromeMat);
        ventTrim.position.set(x * 1.02, 0.72, 0.12);
        g.add(ventTrim);
      });
      const diffuser = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.26, 0.26), carbonMat);
      diffuser.position.set(0, 0.34, -1.94);
      g.add(diffuser);

      // 보닛 중앙 투톤 카본 레이싱 스트라이프 & 에어 벤트
      [-0.22, 0.22].forEach((x) => {
        const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.05, 1.48), carbonMat);
        stripe.position.set(x, 0.94, 1.25);
        stripe.rotation.x = 0.14;
        g.add(stripe);
      });
      const hoodVent = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.06, 0.36), carbonMat);
      hoodVent.position.set(0, 0.96, 1.02);
      hoodVent.rotation.x = 0.12;
      g.add(hoodVent);

      // 돌출된 와이드 블랙 페라리 스타일 그릴 + 크롬 가로바 + 좌우 코너 흡기구
      const grille = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.34, 0.2), carbonMat);
      grille.position.set(0, 0.45, 2.24);
      g.add(grille);
      for (let gy = 0.35; gy <= 0.55; gy += 0.09) {
        const slat = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.032, 0.24), chromeMat);
        slat.position.set(0, gy, 2.25);
        g.add(slat);
      }
      const badge = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.2, 0.08), goldMat);
      badge.position.set(0, 0.72, 2.22);
      g.add(badge);
      [-0.78, 0.78].forEach((x) => {
        const scoop = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.22, 0.2), carbonMat);
        scoop.position.set(x, 0.42, 2.16);
        scoop.rotation.y = x < 0 ? 0.25 : -0.25;
        g.add(scoop);
      });

      // 블랙 베젤 하우징 LED 눈물방울 헤드라이트 + 리어 카본 립 스포일러 + 원형 테일라이트
      [-0.72, 0.72].forEach((x) => {
        const housing = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.12, 0.68), carbonMat);
        housing.position.set(x, 0.84, 1.72);
        housing.rotation.x = 0.24;
        housing.rotation.y = x < 0 ? 0.22 : -0.22;
        g.add(housing);
        const hl = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.13, 0.54), headLightMat);
        hl.position.set(x, 0.86, 1.74);
        hl.rotation.x = 0.24;
        hl.rotation.y = x < 0 ? 0.22 : -0.22;
        g.add(hl);

        const tl = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.14, 12).rotateX(Math.PI / 2), tailLightMat);
        tl.position.set(x * 0.96, 0.82, -1.96);
        g.add(tl);

        [-0.14, 0.14].forEach((dx) => {
          const ex = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.38, 8).rotateX(Math.PI / 2), chromeMat);
          ex.position.set(x * 0.72 + dx, 0.36, -2.02);
          g.add(ex);
        });

        const mir = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.14, 0.22), carbonMat);
        mir.position.set(x * 1.48, 1.08, 0.42);
        g.add(mir);
      });

      // 리어 카본 립 스포일러
      const rearLip = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.1, 0.34), carbonMat);
      rearLip.position.set(0, 1.06, -1.86);
      rearLip.rotation.x = 0.22;
      g.add(rearLip);

      // 오목한 블랙 콕핏 인테리어 데크 & 경사 A필러 윈드실드
      const cockpitFloor = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.16, 1.32), carbonMat);
      cockpitFloor.position.set(0, 0.92, -0.18);
      g.add(cockpitFloor);

      const wsGlass = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.64, 0.08), glassMat);
      wsGlass.position.set(0, 1.24, 0.56);
      wsGlass.rotation.x = -0.68;
      g.add(wsGlass);
      [-0.88, 0.88].forEach((x) => {
        const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.72, 0.12), carbonMat);
        pillar.position.set(x, 1.24, 0.56);
        pillar.rotation.x = -0.68;
        g.add(pillar);
      });
      const wsTop = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.09, 0.12), carbonMat);
      wsTop.position.set(0, 1.48, 0.34);
      g.add(wsTop);

      const leatherMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.72 });
      [-0.44, 0.44].forEach((x) => {
        const seatBack = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.74, 0.22), leatherMat);
        seatBack.position.set(x, 1.18, -0.66);
        seatBack.rotation.x = -0.22;
        g.add(seatBack);
      });

      addRacingDriver(g, -0.44, 0.72, -0.28, 0x0f172a);

    } else if (bodyId === 'buggy') {
      // === 3. 오프로드 버기 (UTV 4x4 듄 버기 — image_949a7b) ===
      // 하부 블랙 언더바디 + 높은 지상고
      const under = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.42, 3.15), carbonMat);
      under.position.set(0, 0.64, -0.05);
      under.castShadow = true;
      g.add(under);

      // 각진 V자형 전면 UTV 후드 & 휀더
      const hood = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.44, 1.18), bodyMat);
      hood.position.set(0, 1.02, 1.32);
      hood.rotation.x = 0.16;
      hood.castShadow = true;
      g.add(hood);
      const hoodAccent = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.46, 1.08), carbonMat);
      hoodAccent.position.set(0, 1.05, 1.32);
      hoodAccent.rotation.x = 0.16;
      g.add(hoodAccent);

      // 전면 공격적인 가로 슬랫 블랙 그릴 + 각진 LED 헤드라이트
      const utvGrille = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.46, 0.24), carbonMat);
      utvGrille.position.set(0, 0.82, 1.94);
      g.add(utvGrille);
      [-0.64, 0.64].forEach((x) => {
        const hl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.16, 0.26), headLightMat);
        hl.position.set(x, 1.06, 1.84);
        hl.rotation.y = x < 0 ? 0.28 : -0.28;
        g.add(hl);
      });

      // 바디 컬러 V자 전면 범퍼 튜브 + 측면 세이프티 바 (TubeGeometry!)
      g.add(makeTube([[-0.98, 0.92, 1.72], [-0.46, 0.56, 2.15], [0.46, 0.56, 2.15], [0.98, 0.92, 1.72]], 0.08, bodyMat, 14, 8));
      [-1, 1].forEach((s) => {
        g.add(makeTube([[s * 0.95, 0.72, 1.15], [s * 0.95, 1.05, -1.18]], 0.075, bodyMat, 10, 8));
        // 리어 휀더 가드
        const rearPanel = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.62, 1.05), carbonMat);
        rearPanel.position.set(s * 0.86, 0.92, -1.05);
        g.add(rearPanel);
      });

      // 전면 굵은 블랙 롤 후프 + 후면 높은 롤바 + 후면 메쉬 네트 + 상단 듀얼 스포트라이트
      g.add(makeTube([[-0.84, 1.05, 0.78], [-0.74, 1.84, 0.62], [0.74, 1.84, 0.62], [0.84, 1.05, 0.78]], 0.085, carbonMat, 16, 8));
      g.add(makeTube([[-0.86, 0.98, -1.12], [-0.72, 2.18, -1.02], [0.72, 2.18, -1.02], [0.86, 0.98, -1.12]], 0.095, carbonMat, 16, 8));

      const rearNet = new THREE.Mesh(
        new THREE.PlaneGeometry(1.42, 0.92),
        new THREE.MeshBasicMaterial({ color: 0x0f172a, wireframe: true })
      );
      rearNet.position.set(0, 1.68, -1.04);
      g.add(rearNet);

      [-0.42, 0.42].forEach((x) => {
        const lampBox = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.24, 0.22), carbonMat);
        lampBox.position.set(x, 2.34, -0.98);
        g.add(lampBox);
        const lens = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.18, 0.05), headLightMat);
        lens.position.set(x, 2.34, -0.86);
        g.add(lens);
      });

      // 2인승 블랙 스포츠 버킷 시트
      [-0.44, 0.44].forEach((x) => {
        const back = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.98, 0.24), darkMat);
        back.position.set(x, 1.38, -0.68);
        back.rotation.x = -0.15;
        g.add(back);
      });
      addRacingDriver(g, -0.44, 0.85, -0.32, 0x22c55e);

    } else if (bodyId === 'sleigh') {
      // === 4. 썰매 익스프레스 (우아한 S곡선 산타 썰매 + 황금 스크롤 러너 + 눈꽃 + 방울 + 바퀴 — image_949dbf) ===
      const slShape = new THREE.Shape();
      slShape.moveTo(-1.85, 1.98);                      // 높게 솟은 뒤 등받이 상단
      slShape.quadraticCurveTo(-1.55, 0.55, -0.95, 0.48); // 뒷면 하부 곡선
      slShape.lineTo(0.85, 0.48);                       // 바닥
      slShape.quadraticCurveTo(1.75, 0.52, 2.22, 1.72); // 앞쪽으로 우아하게 말려 올라가는 S자 앞코!
      slShape.lineTo(1.98, 1.76);
      slShape.quadraticCurveTo(1.42, 0.82, 0.65, 0.82); // 깊은 발판 곡선
      slShape.lineTo(-0.35, 0.82);
      slShape.quadraticCurveTo(-0.62, 1.48, -1.05, 1.56); // 팔걸이 곡선
      slShape.lineTo(-1.58, 1.95);
      slShape.closePath();

      // 좌우 곡선 썰매 측판 (ExtrudeGeometry)
      const sideL = extrudeProfile(slShape, 0.16, 0.04, bodyMat);
      sideL.position.x = -0.88;
      g.add(sideL);
      const sideR = extrudeProfile(slShape, 0.16, 0.04, bodyMat);
      sideR.position.x = 0.88;
      g.add(sideR);

      // 썰매 중앙 본체(발판 격자 + 앞곡선 방패판 + 높은 좌석 + 등받이)
      const footDeck = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.14, 1.85), bodyMat);
      footDeck.position.set(0, 0.56, 0.25);
      g.add(footDeck);
      const seatBench = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.22, 1.05), bodyMat);
      seatBench.position.set(0, 1.18, -0.88);
      g.add(seatBench);
      const seatBack = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.96, 0.18), bodyMat);
      seatBack.position.set(0, 1.56, -1.55);
      seatBack.rotation.x = -0.26;
      g.add(seatBack);
      const prowPanel = new THREE.Mesh(new THREE.BoxGeometry(1.68, 1.15, 0.16), bodyMat);
      prowPanel.position.set(0, 1.18, 1.66);
      prowPanel.rotation.x = 0.46;
      g.add(prowPanel);

      // 화려한 황금 스크롤 썰매 날 & 앞코 골드 장식 + 금방울 2개!
      [-0.94, 0.94].forEach((x) => {
        // 바닥을 가로질러 앞코로 크게 말아 올리는 황금 썰매 날
        g.add(makeTube([
          [x, 0.34, -1.95], [x, 0.22, -0.8], [x, 0.22, 1.15],
          [x, 0.58, 2.25], [x, 1.38, 2.48], [x, 1.66, 1.98]
        ], 0.065, goldMat, 28, 8));
        // 장식용 골드 스크롤 지지대
        g.add(makeTube([[x, 0.24, -0.5], [x, 0.52, -0.25], [x, 0.24, 0.15]], 0.045, goldMat, 12, 6));
        g.add(makeTube([[x, 0.24, 0.55], [x, 0.55, 0.92], [x, 0.32, 1.45]], 0.045, goldMat, 12, 6));

        // 측판 흰 눈꽃 문양 2개씩
        const sf1 = buildSnowflakeDecal(whiteMat);
        sf1.position.set(x * 1.08, 1.24, -1.05);
        g.add(sf1);
        const sf2 = buildSnowflakeDecal(whiteMat);
        sf2.scale.setScalar(0.82);
        sf2.position.set(x * 1.08, 0.85, -0.68);
        g.add(sf2);
      });

      // 앞코에 매달린 황금 징글벨 2개
      [-0.42, 0.42].forEach((x) => {
        const bell = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 10), goldMat);
        bell.position.set(x, 1.38, 2.08);
        g.add(bell);
      });

      addRacingDriver(g, 0, 1.18, -0.78, 0xdc2626);

    } else if (bodyId === 'truck') {
      // === 5. 미니 트럭 (캡오버 1톤 화물트럭 — image_949e7f) ===
      // 하부 스틸 프레임 섀시 & 측면 안전가드 파이프
      const frame = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.28, 3.85), carbonMat);
      frame.position.set(0, 0.54, 0.05);
      g.add(frame);
      [-0.92, 0.92].forEach((x) => {
        g.add(makeTube([[x, 0.44, 0.42], [x, 0.44, -1.15]], 0.05, carbonMat, 6, 6));
      });

      // 앞 캡오버 운전석 (둥근 지붕 + 넓은 파노라마 유리 + 갈색 가죽 시트 2개)
      const cabShape = new THREE.Shape();
      cabShape.moveTo(0.45, 0.55);
      cabShape.lineTo(1.98, 0.55);
      cabShape.lineTo(2.02, 1.26);
      cabShape.lineTo(1.86, 2.18);
      cabShape.quadraticCurveTo(1.78, 2.32, 1.55, 2.34);
      cabShape.lineTo(0.55, 2.32);
      cabShape.lineTo(0.45, 2.18);
      cabShape.closePath();
      g.add(extrudeProfile(cabShape, 1.88, 0.06, bodyMat));

      // 전면 대형 앞유리 & 측면 도어 창문 & 와이퍼
      const frontGlass = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.78, 0.12), glassMat);
      frontGlass.position.set(0, 1.78, 1.94);
      frontGlass.rotation.x = -0.14;
      g.add(frontGlass);
      [-0.97, 0.97].forEach((x) => {
        const sideWin = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.72, 0.95), glassMat);
        sideWin.position.set(x, 1.78, 1.18);
        g.add(sideWin);
        const handle = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.07, 0.24), chromeMat);
        handle.position.set(x, 1.22, 0.85);
        g.add(handle);
      });

      // 전면 와이드 실버 크롬 그릴 + 사각 헤드라이트 + 범퍼 + 흰 번호판
      const grille = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.36, 0.12), chromeMat);
      grille.position.set(0, 0.96, 2.04);
      g.add(grille);
      const bumper = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.22, 0.22), bodyMat);
      bumper.position.set(0, 0.62, 2.08);
      g.add(bumper);
      const plate = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.2, 0.06), whiteMat);
      plate.position.set(0, 0.62, 2.2);
      g.add(plate);
      [-0.68, 0.68].forEach((x) => {
        const hl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.22, 0.14), headLightMat);
        hl.position.set(x, 0.96, 2.06);
        g.add(hl);
      });

      // 운전석 뒤 철제 보호대(헤드에이크 랙)
      [-0.86, -0.43, 0, 0.43, 0.86].forEach((x) => {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.38, 0.08), bodyMat);
        bar.position.set(x, 1.56, 0.34);
        g.add(bar);
      });
      const rackTop = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.1, 0.1), bodyMat);
      rackTop.position.set(0, 2.24, 0.34);
      g.add(rackTop);

      // 긴 오픈 카고 적재함 + 측면 갈비뼈(리브) 패널 + 테일라이트
      const bedFloor = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.16, 2.25), carbonMat);
      bedFloor.position.set(0, 0.82, -0.86);
      g.add(bedFloor);
      [-0.94, 0.94].forEach((x) => {
        const gate = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.46, 2.26), bodyMat);
        gate.position.set(x, 1.08, -0.86);
        gate.castShadow = true;
        g.add(gate);
        for (let rz = -1.75; rz <= 0.05; rz += 0.45) {
          const rib = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.46, 0.07), bodyMat);
          rib.position.set(x, 1.08, rz);
          g.add(rib);
        }
      });
      const tailGate = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.46, 0.12), bodyMat);
      tailGate.position.set(0, 1.08, -1.96);
      g.add(tailGate);
      [-0.72, 0.72].forEach((x) => {
        const tl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.1), tailLightMat);
        tl.position.set(x, 0.72, -2.0);
        g.add(tl);
      });

    } else if (bodyId === 'rocket') {
      // === 6. 로켓 캡슐 (블러드하운드 LSR 초음속 제트 로켓카 — 외향 노멀 완벽 솔리드 조형!) ===
      const orangeMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.22, metalness: 0.28 });

      // LatheGeometry는 Y 오름차순으로 배치해야 노멀이 바깥을 향해 속이 꽉 찬 솔리드 메쉬가 됨!
      const mainPts = [
        new THREE.Vector2(0.01, -2.18),
        new THREE.Vector2(0.58, -2.15),
        new THREE.Vector2(0.76, -1.85),
        new THREE.Vector2(0.86, -0.65),
        new THREE.Vector2(0.78,  0.75),
        new THREE.Vector2(0.56,  1.65),
        new THREE.Vector2(0.01,  1.65)
      ];
      const bodyGeo = new THREE.LatheGeometry(mainPts, 20);
      bodyGeo.rotateX(Math.PI / 2);
      const bodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
      bodyMesh.position.y = 0.74;
      bodyMesh.castShadow = true;
      g.add(bodyMesh);

      const nosePts = [
        new THREE.Vector2(0.01, 1.63),
        new THREE.Vector2(0.56, 1.65),
        new THREE.Vector2(0.30, 2.38),
        new THREE.Vector2(0.01, 2.98)
      ];
      const noseGeo = new THREE.LatheGeometry(nosePts, 20);
      noseGeo.rotateX(Math.PI / 2);
      const noseMesh = new THREE.Mesh(noseGeo, orangeMat);
      noseMesh.position.y = 0.74;
      noseMesh.castShadow = true;
      g.add(noseMesh);

      // 하부 솔리드 카본 언더섀시 & 바퀴 연결 에어로 스트럿
      const underFloor = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.22, 3.45), carbonMat);
      underFloor.position.set(0, 0.34, -0.1);
      g.add(underFloor);
      [-1, 1].forEach((side) => {
        g.add(makeTube([[side * 0.55, 0.46, 1.48], [side * 1.05, 0.46, 1.48]], 0.08, carbonMat, 6, 6));
        g.add(makeTube([[side * 0.62, 0.46, -1.48], [side * 1.08, 0.46, -1.48]], 0.08, carbonMat, 6, 6));
        // 측면 오렌지 초음속 레이싱 사이드포드
        const st = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.24, 2.55), orangeMat);
        st.position.set(side * 0.84, 0.72, -0.45);
        g.add(st);
      });

      // 상단 대형 원형 제트 엔진 에어 인테이크 (블러드하운드 시그니처!)
      const intakeTube = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.46, 2.3, 18).rotateX(Math.PI / 2), bodyMat);
      intakeTube.position.set(0, 1.48, -0.78);
      intakeTube.castShadow = true;
      g.add(intakeTube);
      const intakeLip = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.065, 8, 20), chromeMat);
      intakeLip.position.set(0, 1.48, 0.37);
      g.add(intakeLip);
      const intakeDark = new THREE.Mesh(new THREE.CircleGeometry(0.42, 16), carbonMat);
      intakeDark.position.set(0, 1.48, 0.38);
      g.add(intakeDark);

      // 낮고 길게 누운 전투기형 캐노피 + 내부 조종석 실루엣
      const canopy = new THREE.Mesh(new THREE.SphereGeometry(0.5, 16, 12), glassMat);
      canopy.scale.set(0.86, 0.68, 1.95);
      canopy.position.set(0, 1.24, 0.84);
      g.add(canopy);
      const cockpitRim = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.045, 6, 16), carbonMat);
      cockpitRim.rotation.x = Math.PI / 2;
      cockpitRim.scale.set(0.9, 1.85, 1);
      cockpitRim.position.set(0, 1.18, 0.84);
      g.add(cockpitRim);

      // 거대한 오렌지 수직 꼬리 날개(수직미익) + 후면 애프터버너 노즐
      const finShape = new THREE.Shape();
      finShape.moveTo(-2.05, 1.15);
      finShape.lineTo(-1.05, 1.15);
      finShape.lineTo(-1.52, 2.68);
      finShape.lineTo(-2.12, 2.52);
      finShape.closePath();
      g.add(extrudeProfile(finShape, 0.14, 0.03, orangeMat));

      const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.4, 0.48, 16).rotateX(Math.PI / 2), chromeMat);
      nozzle.position.set(0, 0.74, -2.28);
      g.add(nozzle);
      const glowCore = new THREE.Mesh(
        new THREE.CircleGeometry(0.38, 16),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide })
      );
      glowCore.position.set(0, 0.74, -2.53);
      g.add(glowCore);

    } else {
      // === 7. 레트로 오픈카 (르노 4 e-Plein Air 도어리스 비치 컨버터블 — image_94a1e4) ===
      // 앞 본넷 + 도어 없는 U자 오픈 측면 + 뒤 트렁크 곡선 (ExtrudeGeometry!)
      const retShape = new THREE.Shape();
      retShape.moveTo(-1.72, 0.34);
      retShape.lineTo(1.88, 0.34);
      retShape.quadraticCurveTo(2.02, 0.56, 1.88, 0.94);  // 둥근 레트로 전면 노즈
      retShape.quadraticCurveTo(1.38, 1.18, 0.66, 1.22);  // 볼록한 본넷 라인
      retShape.lineTo(0.42, 0.56);                        // 도어리스 오픈 컷아웃!
      retShape.lineTo(-0.72, 0.56);
      retShape.lineTo(-0.98, 1.22);                       // 뒤쪽 트렁크 측벽
      retShape.lineTo(-1.68, 1.16);
      retShape.quadraticCurveTo(-1.82, 0.78, -1.72, 0.34);
      retShape.closePath();

      // 좌우 측판 + 앞 본넷/뒤 트렁크 중심 채우기
      const retL = extrudeProfile(retShape, 0.22, 0.06, bodyMat);
      retL.position.x = -0.82;
      g.add(retL);
      const retR = extrudeProfile(retShape, 0.22, 0.06, bodyMat);
      retR.position.x = 0.82;
      g.add(retR);

      const retFloor = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.18, 3.45), bodyMat);
      retFloor.position.set(0, 0.44, 0.08);
      g.add(retFloor);
      const retHood = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.68, 1.24), bodyMat);
      retHood.position.set(0, 0.82, 1.26);
      retHood.castShadow = true;
      g.add(retHood);
      const retBack = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.72, 0.78), bodyMat);
      retBack.position.set(0, 0.82, -1.36);
      g.add(retBack);

      // 측면 하단 클래식 블랙 2줄 스트라이프
      [-0.96, 0.96].forEach((x) => {
        [0.42, 0.52].forEach((sy) => {
          const st = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.045, 2.95), carbonMat);
          st.position.set(x, sy, 0.05);
          g.add(st);
        });
      });

      // 바디 컬러 둥근 직립 윈드실드 프레임 + 유리
      const wsFrame = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.82, 0.1), bodyMat);
      wsFrame.position.set(0, 1.56, 0.54);
      wsFrame.rotation.x = -0.22;
      g.add(wsFrame);
      const wsGlass = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.62, 0.13), glassMat);
      wsGlass.position.set(0, 1.56, 0.54);
      wsGlass.rotation.x = -0.22;
      g.add(wsGlass);

      // 2인승 산뜻한 하늘색 퀼팅 시트 (image_94a1e4 포인트!)
      const skySeatMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.65 });
      [-0.42, 0.42].forEach((x) => {
        const cushion = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.24, 0.72), skySeatMat);
        cushion.position.set(x, 0.66, -0.05);
        g.add(cushion);
        const backrest = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.84, 0.22), skySeatMat);
        backrest.position.set(x, 1.12, -0.44);
        backrest.rotation.x = -0.22;
        g.add(backrest);
      });

      // 뒤 트렁크 속 라탄 피크닉 바구니!
      const basketMat = new THREE.MeshStandardMaterial({ color: 0xd6d3d1, roughness: 0.92, flatShading: true });
      const basket = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.48, 0.62), basketMat);
      basket.position.set(0, 1.18, -1.26);
      g.add(basket);
      [-0.36, 0.36].forEach((x) => {
        const strap = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.5, 0.64), new THREE.MeshStandardMaterial({ color: 0x78350f }));
        strap.position.set(x, 1.18, -1.26);
        g.add(strap);
      });

      // 클래식 크롬 앞/뒤 범퍼 + 둥근 레트로 헤드라이트 + 빨간 테일라이트
      const fBump = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 1.98, 10).rotateZ(Math.PI / 2), chromeMat);
      fBump.position.set(0, 0.42, 2.02);
      g.add(fBump);
      const rBump = fBump.clone();
      rBump.position.z = -1.84;
      g.add(rBump);
      const rGrille = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.36, 0.1), whiteMat);
      rGrille.position.set(0, 0.82, 1.92);
      g.add(rGrille);
      [-0.64, 0.64].forEach((x) => {
        const hl = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.14, 12).rotateX(Math.PI / 2), headLightMat);
        hl.position.set(x, 0.84, 1.94);
        g.add(hl);
        const tl = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.32, 0.12), tailLightMat);
        tl.position.set(x * 1.12, 0.84, -1.78);
        g.add(tl);
      });

      addRacingDriver(g, -0.42, 0.78, -0.14, 0xa855f7);
    }

    return g;
  }

  class KartVisual {
    constructor(registry, config) {
      this.registry = registry;
      this.group = new THREE.Group();
      this.bodyRoot = new THREE.Group();
      this.group.add(this.bodyRoot);

      this.frontWheels = [];
      this.allWheels = [];
      this.nameSprite = null;

      this.boostFlame = new THREE.Mesh(
        new THREE.ConeGeometry(0.42, 1.65, 8),
        new THREE.MeshBasicMaterial({ color: 0x2dd4bf, transparent: true, opacity: 0.9 })
      );
      this.boostFlame.rotation.x = -Math.PI / 2;
      this.boostFlame.position.set(0, 0.58, -2.45);
      this.boostFlame.visible = false;
      this.bodyRoot.add(this.boostFlame);

      // 드리프트 시 뒷바퀴 양쪽에서 선명하게 튀는 황금·주황·청백 불꽃 스파크 24개!
      this.driftSparksGroup = new THREE.Group();
      this.driftSparkMeshes = [];
      const sparkGeo = new THREE.BoxGeometry(0.16, 0.16, 1.05);
      const sparkColors = [0xfef08a, 0xfacc15, 0xf97316, 0x38bdf8];
      for (let i = 0; i < 24; i++) {
        const sm = new THREE.Mesh(
          sparkGeo,
          new THREE.MeshBasicMaterial({ color: sparkColors[i % sparkColors.length] })
        );
        this.driftSparksGroup.add(sm);
        this.driftSparkMeshes.push({ mesh: sm, side: i < 12 ? -1 : 1, seed: i * 1.37 });
      }
      this.driftSparksGroup.visible = false;
      this.bodyRoot.add(this.driftSparksGroup);

      this.shieldMesh = new THREE.Mesh(
        new THREE.SphereGeometry(2.45, 16, 14),
        new THREE.MeshStandardMaterial({
          color: 0xc084fc,
          emissive: 0x38bdf8,
          emissiveIntensity: 0.55,
          transparent: true,
          opacity: 0.34,
          roughness: 0.1
        })
      );
      this.shieldMesh.position.set(0, 1.2, 0);
      this.shieldMesh.visible = false;
      this.bodyRoot.add(this.shieldMesh);

      this.freezeMesh = new THREE.Mesh(
        new THREE.BoxGeometry(2.8, 2.3, 4.3),
        new THREE.MeshStandardMaterial({
          color: 0xbae6fd,
          emissive: 0x38bdf8,
          emissiveIntensity: 0.45,
          transparent: true,
          opacity: 0.52,
          roughness: 0.1
        })
      );
      this.freezeMesh.position.set(0, 1.2, 0);
      this.freezeMesh.visible = false;
      this.bodyRoot.add(this.freezeMesh);

      this.rescueDrone = new THREE.Group();
      const droneBody = new THREE.Mesh(
        new THREE.CylinderGeometry(0.9, 0.7, 0.55, 10),
        new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35 })
      );
      droneBody.position.y = 4.6;
      this.rescueDrone.add(droneBody);
      this.droneRotor = new THREE.Mesh(
        new THREE.BoxGeometry(3.2, 0.08, 0.32),
        new THREE.MeshStandardMaterial({ color: 0x0f172a })
      );
      this.droneRotor.position.y = 5.05;
      this.rescueDrone.add(this.droneRotor);
      const beam = new THREE.Mesh(
        new THREE.ConeGeometry(1.6, 3.8, 12, 1, true),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.32, side: THREE.DoubleSide })
      );
      beam.position.y = 2.6;
      this.rescueDrone.add(beam);
      this.rescueDrone.visible = false;
      this.group.add(this.rescueDrone);

      this.meshHolder = new THREE.Group();
      this.bodyRoot.add(this.meshHolder);

      this.applyConfig(config || {});
    }

    applyConfig({ bodyId = 'classic', tireId = 'slick', color = '#ef4444', nickname = '플레이어', showName = true } = {}) {
      while (this.meshHolder.children.length > 0) {
        this.meshHolder.remove(this.meshHolder.children[0]);
      }
      this.frontWheels = [];
      this.allWheels = [];

      const modelGroup = this.registry
        ? this.registry.createWithFallback('karts', bodyId, (p) => buildBodyMesh(bodyId, p || color), color)
        : buildBodyMesh(bodyId, color);
      this.meshHolder.add(modelGroup);

      const yWheel = tireId === 'offroad' ? 0.58 : 0.46;
      // 차종별 휠베이스 맞춤 배치
      const zFront = bodyId === 'truck' ? 1.38 : (bodyId === 'rocket' ? 1.48 : 1.24);
      const zRear  = bodyId === 'truck' ? -1.32 : (bodyId === 'rocket' ? -1.48 : -1.16);
      const xTrack = bodyId === 'classic' ? 1.22 : (bodyId === 'rocket' ? 1.06 : 1.12);
      const wheelCoords = [
        [-xTrack, yWheel, zFront, true],
        [ xTrack, yWheel, zFront, true],
        [-xTrack - 0.04, yWheel, zRear, false],
        [ xTrack + 0.04, yWheel, zRear, false]
      ];
      wheelCoords.forEach(([x, y, z, isFront]) => {
        const w = buildWheelMesh(tireId);
        w.position.set(x, y, z);
        this.meshHolder.add(w);
        this.allWheels.push(w);
        if (isFront) this.frontWheels.push(w);
      });

      if (this.nameSprite) {
        this.group.remove(this.nameSprite);
        this.nameSprite = null;
      }
      if (showName) {
        this.nameSprite = makeNameSprite(nickname, color);
        this.group.add(this.nameSprite);
      }
    }

    setRescueVisible(visible, dt = 0.016) {
      if (!this.rescueDrone) return;
      this.rescueDrone.visible = visible;
      if (visible && this.droneRotor) this.droneRotor.rotation.y += dt * 24;
    }

    setVisualState(steerAngle, isBoosting, opts = {}) {
      this.frontWheels.forEach((w) => {
        w.rotation.y = steerAngle * 0.48;
      });
      if (opts.wheelSpin) {
        this.allWheels.forEach((w) => { w.children[0].rotation.x += opts.wheelSpin; });
      }
      if (this.boostFlame) {
        this.boostFlame.visible = !!isBoosting;
        if (isBoosting) this.boostFlame.scale.setScalar(0.85 + Math.random() * 0.38);
      }
      if (this.shieldMesh) {
        this.shieldMesh.visible = !!opts.shielded;
        if (opts.shielded) {
          this.shieldMesh.rotation.y += 0.05;
          const hue = (Date.now() * 0.0005) % 1;
          this.shieldMesh.material.emissive.setHSL(hue, 0.85, 0.55);
        }
      }
      if (this.freezeMesh) {
        this.freezeMesh.visible = !!opts.frozen;
      }
      // 드리프트 타이어 불꽃 애니메이션
      if (this.driftSparksGroup) {
        const showSparks = !!opts.drifting;
        this.driftSparksGroup.visible = showSparks;
        if (showSparks) {
          const now = Date.now() * 0.018;
          this.driftSparkMeshes.forEach((sp) => {
            const life = (now + sp.seed) % 1.0;
            const spreadX = sp.side * (0.25 + life * 0.95) + Math.sin(sp.seed * 9 + now) * 0.32;
            sp.mesh.position.set(
              sp.side * 1.18 + spreadX,
              0.22 + Math.sin(life * Math.PI) * 1.15,
              -1.1 - life * 3.1
            );
            sp.mesh.rotation.y = sp.side * 0.35;
            sp.mesh.rotation.x = -0.25 + life * 0.6;
            const sc = Math.max(0.18, (1 - life * 0.75) * 1.45);
            sp.mesh.scale.set(sc, sc, sc * 1.35);
          });
        }
      }

      // 오르막·내리막 언덕 경사에 맞춘 자연스러운 차체 피치(기울기)
      const targetPitch = opts.slopePitch || 0;
      this.bodyRoot.rotation.x += (targetPitch - this.bodyRoot.rotation.x) * 0.22;

      const targetScale = opts.shrunk ? 0.58 : 1.0;
      const cur = this.bodyRoot.scale.x;
      const next = cur + (targetScale - cur) * 0.18;
      this.bodyRoot.scale.setScalar(next);
    }
  }

  global.KartVisual = KartVisual;
})(window);
