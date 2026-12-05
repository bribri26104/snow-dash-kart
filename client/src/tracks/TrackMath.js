// 폐곡선 스플라인 기반 트랙 기하학 생성 및 노면·거리 판정 유틸리티
(function (global) {
  class TrackMath {
    constructor(config, sampleCount = 360) {
      this.config = config;
      this.roadWidth = config.roadWidth || 11.5;
      const vecs = config.points.map((p) => new THREE.Vector3(p[0], p[1], p[2]));
      this.curve = new THREE.CatmullRomCurve3(vecs, true, 'catmullrom', 0.5);
      this.sampleCount = sampleCount;
      this.samples = [];
      this.bounds = { minX: Infinity, maxX: -Infinity, minZ: Infinity, maxZ: -Infinity };

      for (let i = 0; i < sampleCount; i++) {
        const t = i / sampleCount;
        const pos = this.curve.getPointAt(t);
        if (pos.y < 0) pos.y = 0;
        const tangent = this.curve.getTangentAt(t).normalize();
        const right = new THREE.Vector3(-tangent.z, 0, tangent.x).normalize();
        this.samples.push({ t, pos, tangent, right });
        this.bounds.minX = Math.min(this.bounds.minX, pos.x);
        this.bounds.maxX = Math.max(this.bounds.maxX, pos.x);
        this.bounds.minZ = Math.min(this.bounds.minZ, pos.z);
        this.bounds.maxZ = Math.max(this.bounds.maxZ, pos.z);
      }
    }

    getFrameAt(t) {
      const tt = ((t % 1) + 1) % 1;
      const pos = this.curve.getPointAt(tt);
      if (pos.y < 0) pos.y = 0;
      const tangent = this.curve.getTangentAt(tt).normalize();
      const right = new THREE.Vector3(-tangent.z, 0, tangent.x).normalize();
      return { t: tt, pos, tangent, right };
    }

    getClosestPoint(x, z) {
      let bestIdx = 0;
      let bestDistSq = Infinity;
      for (let i = 0; i < this.samples.length; i++) {
        const p = this.samples[i].pos;
        const dx = x - p.x;
        const dz = z - p.z;
        const d2 = dx * dx + dz * dz;
        if (d2 < bestDistSq) {
          bestDistSq = d2;
          bestIdx = i;
        }
      }
      const s = this.samples[bestIdx];
      const dx = x - s.pos.x;
      const dz = z - s.pos.z;
      const lateral = dx * s.right.x + dz * s.right.z;
      return {
        t: s.t,
        pos: s.pos,
        tangent: s.tangent,
        right: s.right,
        dist: Math.sqrt(bestDistSq),
        lateral
      };
    }

    buildRoadMesh(texture, options = {}) {
      const segs = this.sampleCount;
      const halfW = this.roadWidth * 0.5;
      const yOffset = options.yOffset || 0.08;
      const positions = [];
      const uvs = [];
      const indices = [];

      for (let i = 0; i <= segs; i++) {
        const s = this.samples[i % segs];
        const leftPt = s.pos.clone().addScaledVector(s.right, -halfW);
        const rightPt = s.pos.clone().addScaledVector(s.right, halfW);
        positions.push(leftPt.x, leftPt.y + yOffset, leftPt.z);
        positions.push(rightPt.x, rightPt.y + yOffset, rightPt.z);
        const v = i / segs;
        uvs.push(0, v);
        uvs.push(1, v);
      }

      const gap = options.gapRange || null;
      for (let i = 0; i < segs; i++) {
        const tMid = (i + 0.5) / segs;
        if (gap && tMid >= gap[0] && tMid <= gap[1]) continue;
        const a = i * 2;
        const b = a + 1;
        const c = a + 2;
        const d = a + 3;
        indices.push(a, b, c);
        indices.push(b, d, c);
      }

      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      geo.setIndex(indices);
      geo.computeVertexNormals();

      const mat = new THREE.MeshStandardMaterial({
        map: texture,
        roughness: options.roughness !== undefined ? options.roughness : 0.72,
        metalness: options.metalness !== undefined ? options.metalness : 0.05,
        side: THREE.DoubleSide
      });

      const mesh = new THREE.Mesh(geo, mat);
      mesh.receiveShadow = true;
      return mesh;
    }

    buildRoadBankMesh(color, yDrop = 2.6, gapRange = null) {
      // 언덕/다리 구간에서 도로 아래가 비어 보이지 않도록 측면 지지대 생성
      const segs = this.sampleCount;
      const halfW = this.roadWidth * 0.5 + 0.35;
      const positions = [];
      const indices = [];

      const pushWall = (sideSign) => {
        const base = positions.length / 3;
        for (let i = 0; i <= segs; i++) {
          const s = this.samples[i % segs];
          const topPt = s.pos.clone().addScaledVector(s.right, sideSign * halfW);
          positions.push(topPt.x, topPt.y + 0.05, topPt.z);
          positions.push(topPt.x, topPt.y - yDrop, topPt.z);
        }
        for (let i = 0; i < segs; i++) {
          const tMid = (i + 0.5) / segs;
          if (gapRange && tMid >= gapRange[0] && tMid <= gapRange[1]) continue;
          const a = base + i * 2;
          const b = a + 1;
          const c = a + 2;
          const d = a + 3;
          indices.push(a, b, c, b, d, c);
        }
      };

      pushWall(-1);
      pushWall(1);

      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      geo.setIndex(indices);
      geo.computeVertexNormals();

      const mat = new THREE.MeshStandardMaterial({
        color,
        roughness: 0.85,
        side: THREE.DoubleSide
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.receiveShadow = true;
      return mesh;
    }

    buildStartGate(accentColor = 0xf59e0b) {
      const f = this.getFrameAt(0);
      const group = new THREE.Group();
      group.position.copy(f.pos);
      const angle = Math.atan2(f.tangent.x, f.tangent.z);
      group.rotation.y = angle;

      const halfW = this.roadWidth * 0.5 + 0.9;
      const pillarGeo = new THREE.CylinderGeometry(0.45, 0.55, 7.2, 10);
      const pillarMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 });
      [-halfW, halfW].forEach((x) => {
        const p = new THREE.Mesh(pillarGeo, pillarMat);
        p.position.set(x, 3.6, 0);
        p.castShadow = true;
        group.add(p);

        const cap = new THREE.Mesh(
          new THREE.SphereGeometry(0.65, 10, 10),
          new THREE.MeshStandardMaterial({ color: accentColor, emissive: accentColor, emissiveIntensity: 0.35 })
        );
        cap.position.set(x, 7.3, 0);
        group.add(cap);
      });

      const banner = new THREE.Mesh(
        new THREE.BoxGeometry(halfW * 2 + 1.2, 1.5, 0.5),
        new THREE.MeshStandardMaterial({ map: ProceduralTextures.checker(), roughness: 0.35 })
      );
      banner.position.set(0, 6.4, 0);
      banner.castShadow = true;
      group.add(banner);

      // 바닥 체크 결승선 (도로 yOffset=0.14보다 충분히 위 + polygonOffset으로 깜박임 완벽 제거)
      const line = new THREE.Mesh(
        new THREE.PlaneGeometry(this.roadWidth, 2.4),
        new THREE.MeshStandardMaterial({
          map: ProceduralTextures.checker(),
          roughness: 0.55,
          polygonOffset: true,
          polygonOffsetFactor: -2,
          polygonOffsetUnits: -2
        })
      );
      line.rotation.x = -Math.PI / 2;
      line.position.set(0, 0.22, 0);
      group.add(line);

      return group;
    }

    buildGimmicksAndItems(group) {
      const gimmickColliders = [];
      const itemBoxes = [];
      const boostTex = ProceduralTextures.boostChevron();
      const qTex = ProceduralTextures.questionMark();

      (this.config.gimmicks || []).forEach((g) => {
        const f = this.getFrameAt(g.t);
        const offset = (g.lateral || 0) * (this.roadWidth * 0.45);
        const pos = f.pos.clone().addScaledVector(f.right, offset);
        const yaw = Math.atan2(f.tangent.x, f.tangent.z);

        if (g.type === 'boost') {
          const pad = new THREE.Mesh(
            new THREE.PlaneGeometry(g.width || 3.6, g.length || 7),
            new THREE.MeshStandardMaterial({
              map: boostTex,
              emissive: 0x14b8a6,
              emissiveIntensity: 0.55,
              roughness: 0.3
            })
          );
          pad.position.set(pos.x, pos.y + 0.16, pos.z);
          pad.rotation.order = 'YXZ';
          pad.rotation.y = yaw;
          pad.rotation.x = -Math.PI / 2;
          group.add(pad);
          gimmickColliders.push({ type: 'boost', pos, radius: 3.4 });
        } else if (g.type === 'jump' || g.type === 'superjump') {
          const isSuper = g.type === 'superjump';
          const rampGroup = new THREE.Group();
          rampGroup.position.copy(pos);
          rampGroup.rotation.y = yaw;
          const ramp = new THREE.Mesh(
            new THREE.BoxGeometry(g.width || 4.2, isSuper ? 0.55 : 0.4, g.length || 6.5),
            new THREE.MeshStandardMaterial({
              map: boostTex,
              color: isSuper ? 0x38bdf8 : 0xf59e0b,
              emissive: isSuper ? 0x0284c7 : 0x000000,
              emissiveIntensity: isSuper ? 0.55 : 0,
              roughness: 0.4
            })
          );
          ramp.position.set(0, isSuper ? 1.15 : 0.65, 0);
          ramp.rotation.x = isSuper ? -0.32 : -0.22;
          ramp.castShadow = true;
          rampGroup.add(ramp);
          group.add(rampGroup);
          gimmickColliders.push({ type: g.type, pos, radius: isSuper ? 4.4 : 3.6 });
        } else if (g.type === 'sandstorm') {
          gimmickColliders.push({ type: 'sandstorm', pos, radius: g.radius || 24.0 });
        } else if (g.type === 'mud') {
          const r = g.radius || 4.2;
          const mudGroup = new THREE.Group();
          mudGroup.position.set(pos.x, pos.y + 0.13, pos.z);
          mudGroup.rotation.y = yaw;
          const mudPlane = new THREE.Mesh(
            new THREE.PlaneGeometry(r * 2.5, r * 2.1),
            new THREE.MeshStandardMaterial({
              map: ProceduralTextures.mudPuddle(),
              transparent: true,
              roughness: 0.72,
              metalness: 0.08,
              depthWrite: false
            })
          );
          mudPlane.rotation.x = -Math.PI / 2;
          mudGroup.add(mudPlane);
          // 3D 진흙 덩어리·돌멩이 디테일
          const clodMat = new THREE.MeshStandardMaterial({ color: 0x452811, roughness: 0.95, flatShading: true });
          for (let c = 0; c < 6; c++) {
            const ang = (c / 6) * Math.PI * 2 + 0.4;
            const dist = r * (0.55 + (c % 2) * 0.32);
            const clod = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32 + (c % 3) * 0.12, 0), clodMat);
            clod.scale.set(1.2, 0.45, 1.0);
            clod.position.set(Math.cos(ang) * dist, 0.08, Math.sin(ang) * dist);
            mudGroup.add(clod);
          }
          group.add(mudGroup);
          gimmickColliders.push({ type: 'mud', pos, radius: r * 0.92 });
        } else if (g.type === 'water') {
          const r = g.radius || 3.8;
          const wGroup = new THREE.Group();
          wGroup.position.set(pos.x, pos.y + 0.13, pos.z);
          wGroup.rotation.y = yaw;
          const waterPlane = new THREE.Mesh(
            new THREE.PlaneGeometry(r * 2.4, r * 2.1),
            new THREE.MeshStandardMaterial({
              map: ProceduralTextures.waterPuddle(),
              transparent: true,
              roughness: 0.12,
              metalness: 0.35,
              depthWrite: false
            })
          );
          waterPlane.rotation.x = -Math.PI / 2;
          wGroup.add(waterPlane);
          // 물 웅덩이 테두리 물결 링
          const ripple = new THREE.Mesh(
            new THREE.RingGeometry(r * 0.42, r * 0.5, 22),
            new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.55, side: THREE.DoubleSide })
          );
          ripple.rotation.x = -Math.PI / 2;
          ripple.position.y = 0.02;
          wGroup.add(ripple);
          group.add(wGroup);
          gimmickColliders.push({ type: 'water', pos, radius: r * 0.9 });
        } else if (g.type === 'pit') {
          const r = g.radius || 3.0;
          const pitGroup = new THREE.Group();
          pitGroup.position.set(pos.x, pos.y + 0.12, pos.z);
          // 어두운 얼음 구덩이 본체
          const hole = new THREE.Mesh(
            new THREE.CylinderGeometry(r, r * 0.6, 1.4, 14),
            new THREE.MeshStandardMaterial({
              color: 0x020617,
              emissive: 0x0369a1,
              emissiveIntensity: 0.35,
              roughness: 0.2
            })
          );
          hole.position.y = -0.62;
          pitGroup.add(hole);
          // 테두리 경고 얼음 링
          const rim = new THREE.Mesh(
            new THREE.TorusGeometry(r, 0.28, 8, 20),
            new THREE.MeshStandardMaterial({ color: 0x7dd3fc, emissive: 0x38bdf8, emissiveIntensity: 0.45 })
          );
          rim.rotation.x = Math.PI / 2;
          rim.position.y = 0.08;
          pitGroup.add(rim);
          group.add(pitGroup);
          gimmickColliders.push({ type: 'pit', pos, radius: r * 0.85 });
        }
      });

      // 물음표 아이템 상자 줄 배치
      const boxGeo = new THREE.BoxGeometry(1.55, 1.55, 1.55);
      (this.config.itemRows || []).forEach((t) => {
        const f = this.getFrameAt(t);
        [-7.6, -3.8, 0, 3.8, 7.6].forEach((lat) => {
          const pos = f.pos.clone().addScaledVector(f.right, lat);
          const mat = new THREE.MeshStandardMaterial({
            map: qTex,
            emissive: 0xd97706,
            emissiveIntensity: 0.25,
            roughness: 0.25
          });
          const cube = new THREE.Mesh(boxGeo, mat);
          cube.position.set(pos.x, pos.y + 1.55, pos.z);
          cube.castShadow = true;
          group.add(cube);
          itemBoxes.push({
            mesh: cube,
            baseY: pos.y + 1.55,
            pos: pos.clone(),
            cooldown: 0
          });
        });
      });

      return { gimmickColliders, itemBoxes };
    }
  }

  global.TrackMath = TrackMath;
})(window);
