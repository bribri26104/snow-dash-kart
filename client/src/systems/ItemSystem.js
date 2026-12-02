// 7종 아이템 실행 및 월드 투사체/함정(바나나·추적 눈덩이·자석 빔·번개·눈보라) 관리 시스템
(function (global) {
  function buildBananaMesh() {
    const g = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xca8a04, emissiveIntensity: 0.25, roughness: 0.35 });
    const stemMat = new THREE.MeshStandardMaterial({ color: 0x713f12, roughness: 0.8 });
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const peel = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.05, 6), mat);
      peel.position.set(Math.cos(a) * 0.32, 0.35, Math.sin(a) * 0.32);
      peel.rotation.z = Math.cos(a) * 0.65;
      peel.rotation.x = Math.sin(a) * 0.65;
      g.add(peel);
    }
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 0.35, 6), stemMat);
    stem.position.y = 0.85;
    g.add(stem);
    return g;
  }

  function buildSnowballMesh() {
    const g = new THREE.Group();
    const ball = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.82, 1),
      new THREE.MeshStandardMaterial({
        color: 0xe0f2fe,
        emissive: 0x38bdf8,
        emissiveIntensity: 0.75,
        roughness: 0.2
      })
    );
    g.add(ball);
    return g;
  }

  class ItemSystem {
    constructor(scene, soundFx, onNotify, onBlizzardHit, onLightningFlash) {
      this.scene = scene;
      this.soundFx = soundFx;
      this.onNotify = onNotify || (() => {});
      this.onBlizzardHit = onBlizzardHit || (() => {});
      this.onLightningFlash = onLightningFlash || (() => {});
      this.group = new THREE.Group();
      this.scene.add(this.group);
      this.bananas = [];
      this.snowballs = [];
      this.magnetLines = [];
    }

    clear() {
      while (this.group.children.length > 0) {
        this.group.remove(this.group.children[0]);
      }
      this.bananas = [];
      this.snowballs = [];
      this.magnetLines = [];
    }

    useItem(user, allRacers) {
      const item = user.heldItem;
      if (!item) return false;
      user.heldItem = null;

      const sorted = [...allRacers].sort((a, b) => b.totalProgress - a.totalProgress);
      const myIdx = sorted.indexOf(user);
      const aheadRacer = myIdx > 0 ? sorted[myIdx - 1] : null;

      if (item.id === 'turbo') {
        user.boostTimer = Math.max(user.boostTimer, 2.5);
        user.ignoreMudTimer = 2.5;
        if (!user.isAI && this.soundFx) this.soundFx.playBoost();
        if (!user.isAI) this.onNotify('🚀 터보 부스터 발동! (2.5초)');
      } else if (item.id === 'banana') {
        const back = new THREE.Vector3(Math.sin(user.yaw), 0, Math.cos(user.yaw));
        const pos = user.pos.clone().addScaledVector(back, -3.4);
        const mesh = buildBananaMesh();
        mesh.position.set(pos.x, pos.y + 0.12, pos.z);
        this.group.add(mesh);
        this.bananas.push({ mesh, pos, owner: user, safeTimer: 0.7, life: 28 });
        if (!user.isAI && this.soundFx) this.soundFx.playItem();
        if (!user.isAI) this.onNotify('🍌 바나나 껍질을 뒤에 투하했습니다!');
      } else if (item.id === 'snowball') {
        const fwd = new THREE.Vector3(Math.sin(user.yaw), 0, Math.cos(user.yaw));
        const pos = user.pos.clone().addScaledVector(fwd, 3.0);
        pos.y += 1.0;
        const mesh = buildSnowballMesh();
        mesh.position.copy(pos);
        this.group.add(mesh);
        this.snowballs.push({
          mesh,
          pos,
          dir: fwd.clone(),
          owner: user,
          target: aheadRacer,
          life: 6.5
        });
        if (!user.isAI && this.soundFx) this.soundFx.playJump();
        if (!user.isAI) {
          this.onNotify(aheadRacer ? `❄️ ${aheadRacer.nickname}에게 추적 눈덩이 발사!` : '❄️ 전방으로 눈덩이 발사!');
        }
      } else if (item.id === 'shield') {
        user.shieldTimer = 5.0;
        if (!user.isAI && this.soundFx) this.soundFx.playLap();
        if (!user.isAI) this.onNotify('🛡️ 무지개 보호막 활성화! (5초)');
      } else if (item.id === 'lightning') {
        this.onLightningFlash();
        if (this.soundFx) this.soundFx.playBoost();
        let hitCount = 0;
        for (let i = 0; i < myIdx; i++) {
          const r = sorted[i];
          if (r.shieldTimer > 0) {
            r.shieldTimer = 0;
            if (!r.isAI) this.onNotify('🛡️ 무지개 보호막으로 번개를 막았습니다!');
          } else {
            r.shrinkTimer = 2.4;
            r.speed *= 0.55;
            hitCount++;
          }
        }
        if (!user.isAI) {
          this.onNotify(hitCount > 0 ? `⚡ 번개 구름! 앞선 ${hitCount}명 소형화·감속!` : '⚡ 번개 구름 발동!');
        } else if (myIdx > sorted.findIndex((r) => !r.isAI)) {
          this.onNotify(`⚡ ${user.nickname}의 번개 구름에 맞았습니다!`);
        }
      } else if (item.id === 'magnet') {
        if (aheadRacer) {
          user.magnetTarget = aheadRacer;
          user.magnetTimer = 3.0;
          user.boostTimer = Math.max(user.boostTimer, 3.0);
          if (!user.isAI && this.soundFx) this.soundFx.playBoost();
          if (!user.isAI) this.onNotify(`🧲 ${aheadRacer.nickname}에게 자석 부스트 연결!`);
        } else {
          user.boostTimer = Math.max(user.boostTimer, 2.0);
          if (!user.isAI) this.onNotify('🧲 선두 자석 부스트 가속!');
        }
      } else if (item.id === 'blizzard') {
        if (!user.isAI) {
          if (this.soundFx) this.soundFx.playSplash();
          this.onNotify('🌨️ 라이벌들에게 눈보라 시야 가림 발동!');
          allRacers.forEach((r) => {
            if (r !== user && r.shieldTimer <= 0) r.speed *= 0.85;
          });
        } else {
          const player = allRacers.find((r) => !r.isAI);
          if (player) {
            if (player.shieldTimer > 0) {
              player.shieldTimer = 0;
              this.onNotify('🛡️ 무지개 보호막으로 눈보라를 막았습니다!');
            } else {
              this.onBlizzardHit(3.0);
              this.onNotify(`🌨️ ${user.nickname}의 눈보라! 3초간 시야 주의!`);
            }
          }
        }
      }
      return true;
    }

    update(dt, allRacers) {
      // 1. 바나나 껍질 충돌 체크
      for (let i = this.bananas.length - 1; i >= 0; i--) {
        const b = this.bananas[i];
        b.life -= dt;
        if (b.safeTimer > 0) b.safeTimer -= dt;
        b.mesh.rotation.y += dt * 1.4;

        let consumed = b.life <= 0;
        if (!consumed) {
          for (const r of allRacers) {
            if (r === b.owner && b.safeTimer > 0) continue;
            const dx = r.pos.x - b.pos.x;
            const dz = r.pos.z - b.pos.z;
            if (dx * dx + dz * dz < 4.4 && !r.airborne) {
              consumed = true;
              if (r.shieldTimer > 0) {
                r.shieldTimer = 0;
                if (!r.isAI) this.onNotify('🛡️ 무지개 보호막으로 바나나를 방어했습니다!');
              } else {
                r.bananaSpinRemaining = Math.PI * 2;
                r.speed *= 0.35;
                if (!r.isAI && this.soundFx) this.soundFx.playSplash();
                if (!r.isAI) this.onNotify('🍌 바나나 껍질에 미끄러졌습니다!');
              }
              break;
            }
          }
        }
        if (consumed) {
          this.group.remove(b.mesh);
          this.bananas.splice(i, 1);
        }
      }

      // 2. 추적 눈덩이 이동 & 명중 체크
      for (let i = this.snowballs.length - 1; i >= 0; i--) {
        const s = this.snowballs[i];
        s.life -= dt;
        s.mesh.rotation.x += dt * 7;
        s.mesh.rotation.y += dt * 5;

        if (s.target && !s.target.finished) {
          const toT = s.target.pos.clone().sub(s.pos);
          toT.y = 0;
          if (toT.lengthSq() > 0.1) {
            toT.normalize();
            s.dir.lerp(toT, Math.min(1, dt * 6.5)).normalize();
          }
        }
        const speed = 56;
        s.pos.x += s.dir.x * speed * dt;
        s.pos.z += s.dir.z * speed * dt;
        s.mesh.position.copy(s.pos);

        let hit = s.life <= 0;
        if (!hit) {
          for (const r of allRacers) {
            if (r === s.owner) continue;
            const dx = r.pos.x - s.pos.x;
            const dz = r.pos.z - s.pos.z;
            if (dx * dx + dz * dz < 5.2) {
              hit = true;
              if (r.shieldTimer > 0) {
                r.shieldTimer = 0;
                if (!r.isAI) this.onNotify('🛡️ 무지개 보호막으로 눈덩이를 막았습니다!');
              } else {
                r.freezeTimer = 1.6;
                r.speed *= 0.42;
                if (!r.isAI && this.soundFx) this.soundFx.playSplash();
                if (!r.isAI) this.onNotify(`❄️ ${s.owner.nickname}의 눈덩이에 얼어붙었습니다!`);
                else if (!s.owner.isAI) this.onNotify(`❄️ ${r.nickname}에게 눈덩이 명중!`);
              }
              break;
            }
          }
        }
        if (hit) {
          this.group.remove(s.mesh);
          this.snowballs.splice(i, 1);
        }
      }
    }
  }

  global.ItemSystem = ItemSystem;
})(window);
