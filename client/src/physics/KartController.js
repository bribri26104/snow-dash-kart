// 카트 주행 물리 (7종 몸체 & 4종 타이어 스펙 반영, 7종 아이템 상태, AI 라이벌 주행, 3바퀴 순위 계산)
(function (global) {
  class KartController {
    constructor(kartVisual, soundFx, options = {}) {
      this.kart = kartVisual;
      this.soundFx = soundFx;
      this.isAI = !!options.isAI;
      this.nickname = options.nickname || '플레이어';
      this.bodySpec = options.bodySpec || KART_BODIES[0];
      this.tireSpec = options.tireSpec || KART_TIRES[0];
      this.color = options.color || '#ef4444';
      this.gridSlot = options.gridSlot || 0;
      this.aiSkill = options.aiSkill || 0.94;
      this.aiLaneOffset = options.aiLaneOffset || 0;
      this.onItemPickup = options.onItemPickup || null;
      this.track = null;
      this.itemSystem = null;
      this.resetState();
    }

    setSpecs(bodySpec, tireSpec, nickname, color) {
      this.bodySpec = bodySpec || this.bodySpec;
      this.tireSpec = tireSpec || this.tireSpec;
      if (nickname) this.nickname = nickname;
      if (color) this.color = color;
    }

    attachTrack(trackInstance, itemSystem) {
      this.track = trackInstance;
      this.itemSystem = itemSystem || null;
      this.resetToStart();
    }

    resetState() {
      this.pos = new THREE.Vector3();
      this.vel = new THREE.Vector3();
      this.yaw = 0;
      this.speed = 0;
      this.vy = 0;
      this.airborne = false;
      this.boostTimer = 0;
      this.ignoreMudTimer = 0;
      this.slipTimer = 0;
      this.deepMudSpinRemaining = 0;
      this.wasInDeepMud = false;
      this.bananaSpinRemaining = 0;
      this.shieldTimer = 0;
      this.freezeTimer = 0;
      this.shrinkTimer = 0;
      this.magnetTimer = 0;
      this.magnetTarget = null;
      this.heldItem = null;
      this.itemReadyTimer = 0;
      this.aiItemDelay = 0;
      this.respawnTimer = 0;
      this.waterRescueTimer = 0;
      this.waterRescueStart = new THREE.Vector3();
      this.waterRescueTarget = new THREE.Vector3();
      this.waterRescueYaw = 0;
      this.pitInvulnTimer = 0;
      this.lap = 1;
      this.maxLaps = 3;
      this.passedHalf = false;
      this.prevT = 0;
      this.totalProgress = 0;
      this.rank = 1;
      this.raceTime = 0;
      this.finishTime = null;
      this.finished = false;
      this.inSandstorm = false;
      this.isDriftingNow = false;
      this.statusText = '정상 주행';
      this.statusType = 'normal';
    }

    resetToStart() {
      this.resetState();
      if (!this.track) return;
      this.maxLaps = this.track.config.laps || 3;
      // 4차선 출발 그리드에 5대 나란히 배치 (gridSlot 0..4)
      const laneOffsets = [-7.2, -3.6, 0, 3.6, 7.2];
      const lat = laneOffsets[this.gridSlot % 5];
      const backT = (1 - 0.008 - Math.floor(this.gridSlot / 5) * 0.01) % 1;
      const f = this.track.math.getFrameAt(backT);
      this.pos.copy(f.pos).addScaledVector(f.right, lat);
      this.yaw = Math.atan2(f.tangent.x, f.tangent.z);
      this.prevT = backT;
      this.totalProgress = 0;
      if (this.kart.setRescueVisible) this.kart.setRescueVisible(false, 0);
      this.syncTransform();
    }

    respawnOnTrack(fromPit = false) {
      if (!this.track) return;
      const closest = this.track.math.getClosestPoint(this.pos.x, this.pos.z);
      const safeT = fromPit ? ((closest.t - 0.025 + 1) % 1) : closest.t;
      const safeFrame = this.track.math.getFrameAt(safeT);
      this.pos.set(safeFrame.pos.x, safeFrame.pos.y + 0.35, safeFrame.pos.z);
      this.yaw = Math.atan2(safeFrame.tangent.x, safeFrame.tangent.z);
      this.vel.set(0, 0, 0);
      this.speed = 0;
      this.vy = 0;
      this.airborne = false;
      this.respawnTimer = 0;
      if (fromPit) this.pitInvulnTimer = 2.0;
      this.syncTransform();
    }

    computeAIInput(closest) {
      const lookAheadT = (closest.t + 0.032) % 1;
      const f = this.track.math.getFrameAt(lookAheadT);
      const target = f.pos.clone().addScaledVector(f.right, this.aiLaneOffset);
      const desiredYaw = Math.atan2(target.x - this.pos.x, target.z - this.pos.z);
      let diff = desiredYaw - this.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;

      return {
        up: true,
        down: false,
        left: diff > 0.08,
        right: diff < -0.08,
        drift: Math.abs(diff) > 0.45
      };
    }

    update(dt, rawInput, allRacers = [], raceActive = true) {
      if (!this.track) return;
      if (!raceActive) {
        this.kart.setVisualState(0, false, {});
        this.syncTransform();
        return;
      }

      if (!this.finished) this.raceTime += dt;

      // 호수/깨진 얼음 물 추락 -> 구조 드론 복귀 연출
      if (this.waterRescueTimer > 0) {
        this.waterRescueTimer -= dt;
        const total = 1.5;
        const elapsedR = total - Math.max(0, this.waterRescueTimer);
        if (elapsedR < 0.5) {
          this.pos.y = -1.35 * (elapsedR / 0.5);
          this.statusText = '물에 풍덩! 구조 중...';
          this.statusType = 'danger';
          if (this.kart.setRescueVisible) this.kart.setRescueVisible(false, dt);
        } else {
          const p = Math.min(1, (elapsedR - 0.5) / 1.0);
          const ease = p * p * (3 - 2 * p);
          this.pos.lerpVectors(this.waterRescueStart, this.waterRescueTarget, ease);
          this.pos.y = this.waterRescueTarget.y + Math.sin(p * Math.PI) * 5.2;
          this.yaw = this.waterRescueYaw;
          this.statusText = '구조 드론으로 복귀 중!';
          this.statusType = 'ice';
          if (this.kart.setRescueVisible) this.kart.setRescueVisible(true, dt);
        }
        if (this.waterRescueTimer <= 0) {
          this.pos.copy(this.waterRescueTarget);
          this.yaw = this.waterRescueYaw;
          this.vel.set(0, 0, 0);
          this.speed = 0;
          this.vy = 0;
          this.airborne = false;
          this.pitInvulnTimer = 2.0;
          if (this.kart.setRescueVisible) this.kart.setRescueVisible(false, dt);
        }
        this.syncTransform();
        return;
      }

      // 얼음 구덩이 추락 복구 대기
      if (this.respawnTimer > 0) {
        this.respawnTimer -= dt;
        this.pos.y -= dt * 7;
        this.statusText = '구덩이 복구 중...';
        this.statusType = 'danger';
        if (this.kart.setRescueVisible) this.kart.setRescueVisible(this.respawnTimer < 0.6, dt);
        if (this.respawnTimer <= 0) {
          if (this.kart.setRescueVisible) this.kart.setRescueVisible(false, dt);
          this.respawnOnTrack(true);
        }
        this.syncTransform();
        return;
      }

      const closest = this.track.math.getClosestPoint(this.pos.x, this.pos.z);
      const halfRoad = this.track.math.roadWidth * 0.5;
      const onAltRoad = this.track.isOnAltRoad ? this.track.isOnAltRoad(this.pos.x, this.pos.z) : false;
      const offRoad = !onAltRoad && (Math.abs(closest.lateral) > halfRoad + 0.5);

      // 호수 / 깨진 얼음 바다 추락 체크
      // 슈퍼 점프대 뒤 끊긴 절벽 협곡 추락 체크 (점프하지 않고 떨어지면 구조 드론 복귀!)
      if (this.track.isInCanyonGap && this.track.isInCanyonGap(closest) && !this.airborne && this.pitInvulnTimer <= 0) {
        this.waterRescueTimer = 1.45;
        this.waterRescueStart.set(this.pos.x, this.pos.y - 6.0, this.pos.z);
        const landFrame = this.track.math.getFrameAt(0.292);
        this.waterRescueTarget.set(landFrame.pos.x, landFrame.pos.y + 0.35, landFrame.pos.z);
        this.waterRescueYaw = Math.atan2(landFrame.tangent.x, landFrame.tangent.z);
        this.vel.set(0, 0, 0);
        this.speed = 0;
        if (!this.isAI && this.soundFx) this.soundFx.playSplash();
        return;
      }
      if (this.track.isInLake && this.track.isInLake(this.pos.x, this.pos.z, closest) && !this.airborne && this.pitInvulnTimer <= 0) {
        this.waterRescueTimer = 1.5;
        this.waterRescueStart.set(this.pos.x, -1.2, this.pos.z);
        this.waterRescueTarget.set(closest.pos.x, closest.pos.y + 0.25, closest.pos.z);
        this.waterRescueYaw = Math.atan2(closest.tangent.x, closest.tangent.z);
        this.vel.set(0, 0, 0);
        this.speed = 0;
        if (!this.isAI && this.soundFx) this.soundFx.playSplash();
        return;
      }

      // 타이머 차감
      if (this.boostTimer > 0) this.boostTimer = Math.max(0, this.boostTimer - dt);
      if (this.ignoreMudTimer > 0) this.ignoreMudTimer = Math.max(0, this.ignoreMudTimer - dt);
      if (this.slipTimer > 0) this.slipTimer = Math.max(0, this.slipTimer - dt);
      if (this.pitInvulnTimer > 0) this.pitInvulnTimer = Math.max(0, this.pitInvulnTimer - dt);
      if (this.shieldTimer > 0) this.shieldTimer = Math.max(0, this.shieldTimer - dt);
      if (this.freezeTimer > 0) this.freezeTimer = Math.max(0, this.freezeTimer - dt);
      if (this.shrinkTimer > 0) this.shrinkTimer = Math.max(0, this.shrinkTimer - dt);
      if (this.itemReadyTimer > 0) this.itemReadyTimer = Math.max(0, this.itemReadyTimer - dt);
      if (this.magnetTimer > 0) {
        this.magnetTimer = Math.max(0, this.magnetTimer - dt);
        if (this.magnetTimer === 0) this.magnetTarget = null;
      }

      const input = (this.isAI || this.finished) ? this.computeAIInput(closest) : rawInput;

      // AI 아이템 자동 사용
      if (this.isAI && this.heldItem && this.itemSystem && !this.finished) {
        this.aiItemDelay -= dt;
        if (this.aiItemDelay <= 0) {
          this.itemSystem.useItem(this, allRacers);
        }
      }

      // 기믹 충돌 체크
      let inMud = false;
      let inDeepMud = false;
      let inSandstorm = false;
      for (const g of this.track.gimmickColliders) {
        const dx = this.pos.x - g.pos.x;
        const dz = this.pos.z - g.pos.z;
        if (dx * dx + dz * dz < g.radius * g.radius) {
          if (g.type === 'boost') {
            if (!this.isAI && this.boostTimer < 1.2 && this.soundFx) this.soundFx.playBoost();
            this.boostTimer = Math.max(this.boostTimer, 1.8);
          } else if (g.type === 'jump' && !this.airborne) {
            this.vy = 11.5;
            this.airborne = true;
            this.boostTimer = Math.max(this.boostTimer, 0.9);
            if (!this.isAI && this.soundFx) this.soundFx.playJump();
          } else if (g.type === 'superjump' && !this.airborne) {
            this.vy = 18.2;
            this.airborne = true;
            this.boostTimer = Math.max(this.boostTimer, 2.2);
            this.speed = Math.max(this.speed, 40);
            if (!this.isAI && this.soundFx) this.soundFx.playJump();
            if (!this.isAI && this.soundFx) this.soundFx.playBoost();
          } else if (g.type === 'sandstorm') {
            inSandstorm = true;
          } else if (g.type === 'arch_waterfall') {
            if (this.track.isArchWaterfallActive && this.track.isArchWaterfallActive() && this.shieldTimer <= 0 && this.slipTimer <= 0.1) {
              this.slipTimer = 1.65;
              this.speed *= 0.55;
              if (!this.isAI && this.soundFx) this.soundFx.playSplash();
            }
          } else if (g.type === 'mud' && !this.airborne) {
            inMud = true;
          } else if (g.type === 'deep_mud' && !this.airborne) {
            inDeepMud = true;
            if (!this.wasInDeepMud) {
              this.deepMudSpinRemaining = Math.PI * 2;
              if (!this.isAI && this.soundFx) this.soundFx.playSplash();
            }
          } else if (g.type === 'water' && !this.airborne) {
            if (!this.isAI && this.slipTimer <= 0 && this.soundFx) this.soundFx.playSplash();
            this.slipTimer = 0.7;
          } else if (g.type === 'pit' && !this.airborne && this.pitInvulnTimer <= 0) {
            this.respawnTimer = 1.3;
            if (!this.isAI && this.soundFx) this.soundFx.playSplash();
            return;
          }
        }
      }

      // 물음표 상자 획득 -> 순위별 가중치 랜덤 아이템 부여!
      for (const b of this.track.itemBoxes) {
        if (b.cooldown > 0) continue;
        const dx = this.pos.x - b.pos.x;
        const dz = this.pos.z - b.pos.z;
        if (dx * dx + dz * dz < 4.4) {
          b.cooldown = 4.0;
          b.mesh.visible = false;
          if (!this.heldItem && typeof rollRandomItem === 'function') {
            this.heldItem = rollRandomItem(this.rank);
            this.itemReadyTimer = 0.35; // 획득 직후 오발 방지, Space 키로 수동 사용!
            if (this.isAI) this.aiItemDelay = 1.8 + Math.random() * 2.5;
            else if (this.onItemPickup) this.onItemPickup(this.heldItem);
          }
          if (!this.isAI && this.soundFx) this.soundFx.playItem();
        }
      }

      // 카트 스펙 & 타이어 반영
      const st = this.bodySpec.stats;
      const baseTop = (29.5 + st.speed * 1.15) * (this.tireSpec.speedMul || 1.0);
      const baseAccel = 19.5 + st.accel * 1.85;
      const handlingMul = 0.85 + st.handling * 0.08 + (this.tireSpec.turnBonus || 0);
      const stabilityMul = 0.8 + st.stability * 0.08;

      // 조향 & 드리프트
      const steerInput = (input.left ? 1 : 0) - (input.right ? 1 : 0);
      const isDrifting = input.drift && Math.abs(this.speed) > 6;
      const steerRate = (isDrifting ? 2.45 : 1.9) * handlingMul * (this.slipTimer > 0 ? 1.3 : 1.0);
      const speedTurnScale = Math.min(1, Math.abs(this.speed) / 8);
      this.yaw += steerInput * steerRate * speedTurnScale * dt * (this.speed >= 0 ? 1 : -1);
      // 모래 폭풍 진입 시 강풍으로 조향이 좌우로 흔들림!
      this.inSandstorm = inSandstorm;
      this.isDriftingNow = isDrifting && !this.airborne;
      if (inSandstorm) {
        this.yaw += Math.sin(this.raceTime * 10.5 + this.gridSlot) * dt * 1.45;
      }

      this.wasInDeepMud = inDeepMud;
      // 깊은 진흙지대 1바퀴 회전 / 바나나 스핀
      if (this.deepMudSpinRemaining > 0) {
        const step = Math.min(this.deepMudSpinRemaining, dt * 7.2);
        this.yaw += step;
        this.deepMudSpinRemaining -= step;
      }
      if (this.bananaSpinRemaining > 0) {
        const step = Math.min(this.bananaSpinRemaining, dt * 8.2);
        this.yaw += step;
        this.bananaSpinRemaining -= step;
      }

      // 자석 부스트 추격 조향 보조
      if (this.magnetTimer > 0 && this.magnetTarget) {
        const toT = this.magnetTarget.pos.clone().sub(this.pos);
        if (toT.length() > 3.5 && toT.length() < 65) {
          const desired = Math.atan2(toT.x, toT.z);
          let diff = desired - this.yaw;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          this.yaw += diff * Math.min(1, dt * 3.5);
        }
      }

      // 최고속도 계산 (AI는 플레이어와 흥미로운 접전을 위해 미세 속도 조정)
      let maxSpeed = this.isAI ? baseTop * this.aiSkill : baseTop;
      const ignoreMud = this.ignoreMudTimer > 0;
      const mudResist = this.tireSpec.mudResist || 0;

      if (this.freezeTimer > 0) maxSpeed *= 0.48;
      else if (this.shrinkTimer > 0) maxSpeed *= 0.62;
      else if (inDeepMud && !ignoreMud) maxSpeed = baseTop * 0.30;
      else if (this.boostTimer > 0) maxSpeed = baseTop * 1.35;
      else if (inMud && !ignoreMud) maxSpeed = baseTop * (0.52 + mudResist * 0.32);
      else if (offRoad && !ignoreMud) {
        const offMul = this.track.config.offRoadSpeedMul !== undefined ? this.track.config.offRoadSpeedMul : 0.66;
        maxSpeed = baseTop * (offMul + mudResist * 0.14);
      }

      const accel = this.boostTimer > 0 ? baseAccel * 1.45 : baseAccel;
      if (input.up) {
        this.speed = Math.min(maxSpeed, this.speed + accel * dt);
      } else if (input.down) {
        this.speed = Math.max(-12, this.speed - 28 * dt);
      } else {
        this.speed *= Math.pow(0.96, dt * 60);
      }
      if (this.speed > maxSpeed) {
        this.speed = Math.max(maxSpeed, this.speed - 26 * dt);
      }

      // 빙판 / 드리프트 그립
      const forward = new THREE.Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw));
      const targetVel = forward.clone().multiplyScalar(this.speed);
      let grip = this.track.config.gripFactor || 1.0;
      if (grip < 0.85) {
        grip = Math.min(0.96, grip + (this.tireSpec.iceGripBonus || 0) + (stabilityMul - 1) * 0.25);
      }
      if (isDrifting) grip *= 0.48;
      if (this.slipTimer > 0 && !ignoreMud) grip *= 0.38;
      const blend = Math.min(1, dt * (6.5 * grip + 1.5));
      this.vel.lerp(targetVel, blend);

      this.pos.x += this.vel.x * dt;
      this.pos.z += this.vel.z * dt;

      // 카트 간 부드러운 충돌 밀어내기
      for (const other of allRacers) {
        if (other === this) continue;
        const dx = this.pos.x - other.pos.x;
        const dz = this.pos.z - other.pos.z;
        const minD = 2.6;
        const d2 = dx * dx + dz * dz;
        if (d2 < minD * minD && d2 > 0.0001) {
          const d = Math.sqrt(d2);
          const push = (minD - d) * 0.5;
          this.pos.x += (dx / d) * push;
          this.pos.z += (dz / d) * push;
        }
      }

      // 성벽·언덕·양·북극곰 실체 장애물 충돌
      let hitCritter = null;
      const obstacles = this.track.solidObstacles || [];
      for (const ob of obstacles) {
        const dx = this.pos.x - ob.pos.x;
        const dz = this.pos.z - ob.pos.z;
        const minDist = ob.radius + 1.35;
        const d2 = dx * dx + dz * dz;
        if (d2 < minDist * minDist && d2 > 0.0001) {
          const dist = Math.sqrt(d2);
          const nx = dx / dist;
          const nz = dz / dist;
          this.pos.x = ob.pos.x + nx * (minDist + 0.12);
          this.pos.z = ob.pos.z + nz * (minDist + 0.12);
          this.vel.x = nx * 8;
          this.vel.z = nz * 8;
          this.speed = Math.min(this.speed, 4) * -0.45;
          if ((ob.type === 'sheep' || ob.type === 'bear' || ob.type === 'mummy' || ob.type === 'camel' || ob.type === 'genie' || ob.type === 'jasmine') && ob.ref) {
            hitCritter = ob.type;
            if (ob.ref.shockTimer <= 0.4) {
              if (ob.type === 'sheep' && this.track.triggerSheepShock) this.track.triggerSheepShock(ob.ref);
              if (ob.type === 'bear' && this.track.triggerBearShock) this.track.triggerBearShock(ob.ref);
              if (ob.type === 'mummy' && this.track.triggerMummyShout) this.track.triggerMummyShout(ob.ref);
              if (ob.type === 'camel' && this.track.triggerCamelShout) this.track.triggerCamelShout(ob.ref);
              if (ob.type === 'genie' && this.track.triggerGenieShout) this.track.triggerGenieShout(ob.ref);
              if (ob.type === 'jasmine' && this.track.triggerJasmineShout) this.track.triggerJasmineShout(ob.ref);
              if (!this.isAI && this.soundFx) {
                if (ob.type === 'mummy' && this.soundFx.playMummy) this.soundFx.playMummy();
                else if ((ob.type === 'genie' || ob.type === 'jasmine') && this.soundFx.playItemPickup) this.soundFx.playItemPickup();
                else if (this.soundFx.playSheep) this.soundFx.playSheep();
              }
            }
          }
        }
      }


      // 정밀 직사각형 벽(부조 벽, 긴 분수대 등) OBB 충돌 — 보이지 않는 여백 없이 실제 벽면에 닿을 때만 충돌!
      const boxes = this.track.solidBoxes || [];
      for (const bx of boxes) {
        const dx = this.pos.x - bx.cx;
        const dz = this.pos.z - bx.cz;
        // 월드 -> 박스 로컬 좌표 변환 (회전 -bx.yaw)
        const lx =  dx * bx.cosY - dz * bx.sinY;
        const lz =  dx * bx.sinY + dz * bx.cosY;
        const kartR = 1.25;
        const clampedX = Math.max(-bx.halfW, Math.min(bx.halfW, lx));
        const clampedZ = Math.max(-bx.halfD, Math.min(bx.halfD, lz));
        let diffX = lx - clampedX;
        let diffZ = lz - clampedZ;
        const d2 = diffX * diffX + diffZ * diffZ;
        if (d2 < kartR * kartR) {
          let pushX = 0, pushZ = 0;
          if (d2 > 0.00001) {
            const d = Math.sqrt(d2);
            const pen = kartR - d + 0.08;
            pushX = (diffX / d) * pen;
            pushZ = (diffZ / d) * pen;
          } else {
            // 중심이 박스 내부에 들어간 경우 가장 가까운 면으로 밀어냄
            const ox = bx.halfW - Math.abs(lx);
            const oz = bx.halfD - Math.abs(lz);
            if (ox < oz) pushX = (lx >= 0 ? 1 : -1) * (ox + kartR + 0.08);
            else pushZ = (lz >= 0 ? 1 : -1) * (oz + kartR + 0.08);
          }
          // 로컬 -> 월드 좌표 역변환 (회전 +bx.yaw)
          const wx =  pushX * bx.cosY + pushZ * bx.sinY;
          const wz = -pushX * bx.sinY + pushZ * bx.cosY;
          this.pos.x += wx;
          this.pos.z += wz;
          const wLen = Math.hypot(wx, wz) || 1;
          const nwx = wx / wLen, nwz = wz / wLen;
          const vn = this.vel.x * nwx + this.vel.z * nwz;
          if (vn < 0) {
            this.vel.x -= nwx * vn * 1.25;
            this.vel.z -= nwz * vn * 1.25;
            this.speed *= 0.72;
          }
        }
      }

      // 성벽·수정얼음 동굴 corridorRanges 벽면 통과 원천 차단
      const after = this.track.math.getClosestPoint(this.pos.x, this.pos.z);
      let maxLateral = this.track.config.id === "egypt_desert" ? 260.0 : (onAltRoad ? 140.0 : (halfRoad + 26.0));
      let inCorridorWall = false;
      const corridors = this.track.corridorRanges || [];
      for (const cr of corridors) {
        if (after.t >= cr.tStart && after.t <= cr.tEnd) {
          if (Math.abs(closest.lateral) <= cr.maxLateral + 1.8) {
            // 도로 내부 주행 중 -> 가드레일 밖으로 못 나가게 안쪽 고정
            maxLateral = Math.min(maxLateral, cr.maxLateral);
            inCorridorWall = true;
          } else if (Math.abs(after.lateral) < cr.maxLateral + 2.8) {
            // 도로 바깥 모래 바닥에서 언덕 옹벽/가드레일을 뚫고 올라가는 편법 차단!
            const pushed = Math.sign(after.lateral || closest.lateral || 1) * (cr.maxLateral + 2.85);
            this.pos.x = after.pos.x + after.right.x * pushed;
            this.pos.z = after.pos.z + after.right.z * pushed;
            this.speed *= 0.68;
            const proj = this.vel.x * after.tangent.x + this.vel.z * after.tangent.z;
            this.vel.set(after.tangent.x * proj * 0.68, 0, after.tangent.z * proj * 0.68);
          }
        }
      }
      if (Math.abs(after.lateral) > maxLateral) {
        const clamped = Math.sign(after.lateral) * maxLateral;
        this.pos.x = after.pos.x + after.right.x * clamped;
        this.pos.z = after.pos.z + after.right.z * clamped;
        const wallBounce = inCorridorWall ? 0.82 : 0.75;
        this.speed *= wallBounce;
        const proj = this.vel.x * after.tangent.x + this.vel.z * after.tangent.z;
        this.vel.set(after.tangent.x * proj * wallBounce, 0, after.tangent.z * proj * wallBounce);
      }

      // 고저차 & 점프 중력 (도로 위일 때만 언덕 높이 적용, 바깥 모래 바닥에서는 항상 y=0 유지 -> 공중 부양 편법 원천 차단!)
      const onMainRoadSurface = Math.abs(after.lateral) <= halfRoad + 1.25;
      const groundY = onMainRoadSurface ? after.pos.y : 0.0;
      if (this.airborne || this.pos.y > groundY + 0.05) {
        this.vy -= 26 * dt;
        this.pos.y += this.vy * dt;
        if (this.pos.y <= groundY) {
          this.pos.y = groundY;
          this.vy = 0;
          this.airborne = false;
        }
      } else {
        this.pos.y = groundY;
      }

      // HUD 상태 텍스트
      if (this.freezeTimer > 0) {
        this.statusText = '❄️ 빙결 감속!';
        this.statusType = 'ice';
      } else if (this.shrinkTimer > 0) {
        this.statusText = '⚡ 번개 소형화!';
        this.statusType = 'danger';
      } else if (this.bananaSpinRemaining > 0) {
        this.statusText = '🍌 바나나 스핀!';
        this.statusType = 'warn';
      } else if (hitCritter) {
        this.statusText = hitCritter === 'camel' ? '낙타와 충돌! 낙타~!' : (hitCritter === 'mummy' ? '미라와 충돌! 크아아!' : (hitCritter === 'bear' ? '북극곰과 충돌! 크앙!' : '양과 충돌! 메에~!'));
        this.statusType = 'warn';
      } else if (inSandstorm) {
        this.statusText = '🌪️ 모래 폭풍! (시야 흐림·조향 흔들림)';
        this.statusType = 'danger';
      } else if (this.magnetTimer > 0) {
        this.statusText = '🧲 자석 부스트 추격!';
        this.statusType = 'boost';
      } else if (this.boostTimer > 0) {
        this.statusText = '🚀 부스터 가속!';
        this.statusType = 'boost';
      } else if (this.airborne) {
        this.statusText = '점프 체공!';
        this.statusType = 'boost';
      } else if (this.deepMudSpinRemaining > 0) {
        this.statusText = '깊은 늪지 진흙! (1바퀴 회전)';
        this.statusType = 'danger';
      } else if (inDeepMud) {
        this.statusText = '깊은 늪지 진흙 (속도 30%)';
        this.statusType = 'warn';
      } else if (inMud) {
        this.statusText = '진흙탕 감속';
        this.statusType = 'warn';
      } else if (this.slipTimer > 0) {
        this.statusText = '물 웅덩이 미끄러짐';
        this.statusType = 'warn';
      } else if (this.track.config.gripFactor < 0.7) {
        this.statusText = isDrifting ? '빙판 드리프트!' : '빙판 노면';
        this.statusType = 'ice';
      } else {
        this.statusText = offRoad
          ? (this.track.config.id === 'egypt_desert' ? '🏜️ 깊은 사막 모래 (강력 감속)' : '코스 이탈 (감속)')
          : '정상 주행';
        this.statusType = offRoad ? 'warn' : 'normal';
      }

      // 3바퀴 랩 카운트 & 순위용 진행률(totalProgress) 계산
      if (after.t > 0.42 && after.t < 0.62) {
        this.passedHalf = true;
      }
      if (this.passedHalf && this.prevT > 0.85 && after.t < 0.15) {
        this.passedHalf = false;
        if (this.lap < this.maxLaps) {
          this.lap += 1;
          if (!this.isAI && this.soundFx) this.soundFx.playLap();
        } else if (!this.finished) {
          this.finished = true;
          this.finishTime = this.raceTime;
          if (!this.isAI && this.soundFx) this.soundFx.playLap();
        }
      }
      this.prevT = after.t;
      // 출발선 직후 뒤(t > 0.95)에 있을 때 1랩 시작 전 음수 보정
      const normalizedT = (this.lap === 1 && !this.passedHalf && after.t > 0.85) ? (after.t - 1.0) : after.t;
      this.totalProgress = this.finished
        ? (this.maxLaps + 10 - (this.finishTime || 999) * 0.001)
        : ((this.lap - 1) + normalizedT);

      // 오르막·내리막 언덕 경사에 맞춘 자연스러운 피치 계산
      const forwardDot = Math.sin(this.yaw) * after.tangent.x + Math.cos(this.yaw) * after.tangent.z;
      const slopeY = after.tangent.y * (forwardDot >= 0 ? 1 : -1);
      const slopePitch = this.airborne
        ? Math.max(-0.42, Math.min(0.42, -this.vy * 0.022))
        : -Math.asin(Math.max(-0.42, Math.min(0.42, slopeY)));

      this.kart.setVisualState(steerInput, this.boostTimer > 0, {
        wheelSpin: this.speed * dt * 0.8,
        drifting: this.isDriftingNow,
        slopePitch,
        shielded: this.shieldTimer > 0,
        frozen: this.freezeTimer > 0,
        shrunk: this.shrinkTimer > 0
      });
      this.syncTransform();
    }

    syncTransform() {
      this.kart.group.position.copy(this.pos);
      this.kart.group.rotation.y = this.yaw;
    }
  }

  global.KartController = KartController;
})(window);
