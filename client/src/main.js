// 3단계 메인 앱: 3D 개러지 -> 최대 30명 학급 대기실(관리자 제어) -> 1라운드 랜덤전 -> 전원 복귀 -> 2라운드 등수별 리그전
(function (global) {
  function initApp() {
    const container = document.getElementById('viewport');
    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    let lowQuality = false;
    function applyQualityMode() {
      renderer.setPixelRatio(lowQuality ? 1 : Math.min(window.devicePixelRatio, 2));
      renderer.shadowMap.enabled = !lowQuality;
      dirLight.castShadow = !lowQuality;
      renderer.setSize(container.clientWidth, container.clientHeight);
      const qBtn = document.getElementById('btnQuality');
      if (qBtn) {
        qBtn.textContent = lowQuality ? '화질: 저사양(크롬북)' : '화질: 일반';
        qBtn.classList.toggle('active', lowQuality);
      }
    }
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(58, container.clientWidth / container.clientHeight, 0.5, 2400);

    const hemiLight = new THREE.HemisphereLight(0xffffff, 0x334155, 0.85);
    scene.add(hemiLight);
    const dirLight = new THREE.DirectionalLight(0xffffff, 1.05);
    dirLight.position.set(80, 120, 60);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.set(1024, 1024);
    dirLight.shadow.camera.left = -160;
    dirLight.shadow.camera.right = 160;
    dirLight.shadow.camera.top = 160;
    dirLight.shadow.camera.bottom = -160;
    scene.add(dirLight);

    const soundFx = new SoundEngine();
    const registry = new ModelRegistry({ karts: {}, landmarks: {} });

    // === 3D 개러지 쇼룸 무대 ===
    const garageGroup = new THREE.Group();
    const pedestal = new THREE.Mesh(
      new THREE.CylinderGeometry(4.2, 4.8, 0.6, 28),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35, metalness: 0.45 })
    );
    pedestal.position.y = -0.3;
    garageGroup.add(pedestal);
    const pedRing = new THREE.Mesh(
      new THREE.TorusGeometry(4.3, 0.12, 8, 36),
      new THREE.MeshBasicMaterial({ color: 0x2dd4bf })
    );
    pedRing.rotation.x = Math.PI / 2;
    pedRing.position.y = 0.02;
    garageGroup.add(pedRing);

    const spotKey = new THREE.SpotLight(0xfffbeb, 2.2, 32, Math.PI * 0.24, 0.55, 1.0);
    spotKey.position.set(-4.5, 9.5, 6.2);
    spotKey.target.position.set(0, 0.8, 0);
    garageGroup.add(spotKey);
    garageGroup.add(spotKey.target);

    const spotRim = new THREE.SpotLight(0x38bdf8, 1.8, 30, Math.PI * 0.26, 0.6, 1.0);
    spotRim.position.set(5.2, 8.2, -5.5);
    spotRim.target.position.set(0, 1.0, 0);
    garageGroup.add(spotRim);
    garageGroup.add(spotRim.target);

    const overheadBeam = new THREE.Mesh(
      new THREE.ConeGeometry(4.4, 8.8, 24, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0xe0f2fe, transparent: true, opacity: 0.075,
        side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending
      })
    );
    overheadBeam.position.set(0, 4.4, 0);
    garageGroup.add(overheadBeam);

    const lightRing = new THREE.Mesh(
      new THREE.TorusGeometry(2.6, 0.08, 8, 28),
      new THREE.MeshBasicMaterial({ color: 0xfef9c3 })
    );
    lightRing.rotation.x = Math.PI / 2;
    lightRing.position.set(0, 6.2, 0);
    garageGroup.add(lightRing);

    const previewKart = new KartVisual(registry, { bodyId: 'classic', tireId: 'slick', color: '#ef4444', nickname: '스피드왕' });
    garageGroup.add(previewKart.group);
    scene.add(garageGroup);

    // 토스트 & 대형 아이템 획득 배너
    let toastTimeout = null;
    function showToast(msg) {
      const el = document.getElementById('toastBox');
      el.textContent = msg;
      el.classList.remove('hidden');
      clearTimeout(toastTimeout);
      toastTimeout = setTimeout(() => el.classList.add('hidden'), 2400);
    }

    let pickupTimeout = null;
    function showItemPickupBanner(item) {
      const el = document.getElementById('itemPickupBanner');
      document.getElementById('pickupIcon').textContent = item.icon;
      document.getElementById('pickupName').textContent = `${item.name} 획득!`;
      document.getElementById('pickupDesc').textContent = `${item.desc} · [Space] 키로 사용`;
      el.style.borderColor = item.color;
      el.classList.remove('hidden');
      clearTimeout(pickupTimeout);
      pickupTimeout = setTimeout(() => el.classList.add('hidden'), 2200);
    }

    let blizzardTimer = 0;
    function triggerBlizzard(dur) {
      blizzardTimer = Math.max(blizzardTimer, dur);
      document.getElementById('blizzardOverlay').classList.remove('hidden');
    }
    function triggerLightningFlash() {
      const fl = document.getElementById('lightningOverlay');
      fl.classList.remove('hidden');
      setTimeout(() => fl.classList.add('hidden'), 220);
    }

    const itemSystem = new ItemSystem(scene, soundFx, showToast, triggerBlizzard, triggerLightningFlash);

    const playerChoice = {
      nickname: '스피드왕',
      bodyId: 'classic',
      tireId: 'slick',
      color: '#ef4444',
      trackKey: 'meadow_castle'
    };

    let mode = 'garage';
    let latestCeremonyWinners = []; // 'garage' | 'lobby' | 'countdown' | 'racing' | 'results'
    let currentRoomMeta = null;
    let currentTrack = null;
    let racers = [];
    let remotePeers = new Map(); // 온라인 모드에서 다른 플레이어 보간용
    let playerController = null;
    let countdownVal = 3;
    let countdownTimer = 0;
    let cameraMode = 'follow';
    let orbitYaw = 0;
    let orbitPitch = 0.82;
    let orbitDist = 235;
    let dragging = false;
    let lastMouse = { x: 0, y: 0 };
    const input = { up: false, down: false, left: false, right: false, drift: false };

    // === 네트워크 클라이언트 (실서버 Socket.io + 24명 교실 시뮬레이터) ===
    const net = new NetworkClient({
      onLobbyState(state, isOnline) {
        renderLobbyScreen(state, isOnline);
      },
      onAdminAuth(res) {
        if (res.ok) {
          document.getElementById('adminLoginRow').classList.add('hidden');
          document.getElementById('adminControls').classList.remove('hidden');
          if (res.observerOnly) {
            enterLobbyView();
            showToast('🔑 교사(관리자) 전용 통제실에 입장했습니다. (레이싱 미참가)');
          } else {
            showToast('🔑 교사(관리자) 모드가 활성화되었습니다.');
          }
        } else {
          showToast(res.message || 'PIN 번호가 올바르지 않습니다.');
        }
      },
      onCeremonyOpen(data) {
        if (data && data.winners) latestCeremonyWinners = data.winners;
        showCeremonyScreen();
      },
      onRaceStart(payload) {
        startRoomRace(payload);
      },
      onPeerState(peer) {
        const remote = remotePeers.get(peer.id);
        if (remote) {
          remote.targetPos.set(peer.x, peer.y, peer.z);
          remote.targetYaw = peer.yaw;
          remote.lap = peer.lap || 1;
          remote.totalProgress = peer.totalProgress || 0;
          remote.boost = !!peer.boost;
          remote.shielded = !!peer.shielded;
          remote.frozen = !!peer.frozen;
          remote.shrunk = !!peer.shrunk;
        }
      },
      onPeerItemEvent(ev) {
        if (ev.type === 'blizzard') {
          if (playerController && playerController.shieldTimer > 0) {
            playerController.shieldTimer = 0;
            showToast('🛡️ 무지개 보호막으로 눈보라를 막았습니다!');
          } else {
            triggerBlizzard(3.0);
            showToast(`🌨️ ${ev.nickname}의 눈보라 공격!`);
          }
        } else if (ev.type === 'lightning') {
          triggerLightningFlash();
          if (playerController && playerController.rank < ev.rank) {
            if (playerController.shieldTimer > 0) {
              playerController.shieldTimer = 0;
              showToast('🛡️ 무지개 보호막으로 번개를 막았습니다!');
            } else {
              playerController.shrinkTimer = 2.4;
              playerController.speed *= 0.55;
              showToast(`⚡ ${ev.nickname}의 번개 구름!`);
            }
          }
        }
      },
      onForceFinished(summary) {
        handleForceFinish(summary);
      },
      onReturnLobby() {
        enterLobbyView();
      },
      onError(msg) {
        showToast(msg);
      }
    });

    // === 1. 개러지 UI ===
    function renderGarageUI() {
      const bodyList = document.getElementById('bodyList');
      bodyList.innerHTML = '';
      KART_BODIES.forEach((b) => {
        const btn = document.createElement('button');
        btn.className = 'choice-btn' + (playerChoice.bodyId === b.id ? ' active' : '');
        btn.innerHTML = `<strong>${b.name}</strong><span>${b.tag}</span>`;
        btn.addEventListener('click', () => {
          playerChoice.bodyId = b.id;
          playerChoice.color = b.defaultColor;
          document.getElementById('paintPicker').value = b.defaultColor;
          syncGaragePreview();
          renderGarageUI();
        });
        bodyList.appendChild(btn);
      });

      const tireList = document.getElementById('tireList');
      tireList.innerHTML = '';
      KART_TIRES.forEach((t) => {
        const btn = document.createElement('button');
        btn.className = 'choice-btn' + (playerChoice.tireId === t.id ? ' active' : '');
        btn.innerHTML = `<strong>${t.name}</strong><span>${t.desc}</span>`;
        btn.addEventListener('click', () => {
          playerChoice.tireId = t.id;
          syncGaragePreview();
          renderGarageUI();
        });
        tireList.appendChild(btn);
      });

      const swatchRow = document.getElementById('swatchRow');
      swatchRow.innerHTML = '';
      PAINT_PALETTE.forEach((hex) => {
        const sw = document.createElement('button');
        sw.className = 'swatch' + (playerChoice.color.toLowerCase() === hex ? ' active' : '');
        sw.style.background = hex;
        sw.title = hex;
        sw.addEventListener('click', () => {
          playerChoice.color = hex;
          document.getElementById('paintPicker').value = hex;
          syncGaragePreview();
          renderGarageUI();
        });
        swatchRow.appendChild(sw);
      });

      const body = KART_BODIES.find((b) => b.id === playerChoice.bodyId) || KART_BODIES[0];
      document.getElementById('statSpeed').style.width = `${(body.stats.speed / 5) * 100}%`;
      document.getElementById('statAccel').style.width = `${(body.stats.accel / 5) * 100}%`;
      document.getElementById('statHandle').style.width = `${(body.stats.handling / 5) * 100}%`;
      document.getElementById('statStab').style.width = `${(body.stats.stability / 5) * 100}%`;
    }

    function syncGaragePreview() {
      previewKart.applyConfig({
        bodyId: playerChoice.bodyId,
        tireId: playerChoice.tireId,
        color: playerChoice.color,
        nickname: playerChoice.nickname || '스피드왕',
        showName: true
      });
    }

    document.getElementById('nickInput').addEventListener('input', (e) => {
      playerChoice.nickname = e.target.value.trim() || '스피드왕';
      syncGaragePreview();
    });
    document.getElementById('paintPicker').addEventListener('input', (e) => {
      playerChoice.color = e.target.value;
      syncGaragePreview();
      renderGarageUI();
    });

    // === 2. 30명 대기실 UI ===
    function renderLobbyScreen(state, isOnline) {
      document.getElementById('lobbyCount').textContent = `${state.players.length} / ${state.maxPlayers}명 입장`;
      const modeBadge = document.getElementById('netModeBadge');
      modeBadge.textContent = isOnline ? '🟢 온라인 멀티플레이어 서버 연결됨' : '🏫 24명 학급 시뮬레이션 모드 (미리보기)';

      const sizes = MatchMaker.computeRoomSizes(state.players.length, 5);
      document.getElementById('roomSplitInfo').textContent = sizes.length
        ? `자동 조 편성: ${sizes.map((n) => n + '명').join(' · ')} (총 ${sizes.length}개 조)`
        : '학생 입장 대기 중...';

      // 관리자 컨트롤 표시
      if (net.isAdmin) {
        document.getElementById('adminLoginRow').classList.add('hidden');
        document.getElementById('adminControls').classList.remove('hidden');
      } else {
        document.getElementById('adminLoginRow').classList.remove('hidden');
        document.getElementById('adminControls').classList.add('hidden');
      }

      latestCeremonyWinners = state.ceremonyWinners || [];
      const cerBtn = document.getElementById('btnLobbyCeremony');
      if (cerBtn) cerBtn.classList.toggle('hidden', !state.round3Completed || latestCeremonyWinners.length === 0);

      const forceLobbyBtn = document.getElementById('btnAdminForceLobby');
      if (forceLobbyBtn) forceLobbyBtn.classList.toggle('hidden', state.phase === 'lobby');

      const hasAnyR1Rank = state.players.some((p) => p.round1Rank);
      const hasAnyR2Rank = state.players.some((p) => p.round2Rank);
      const canStartR2 = (state.round1Completed || hasAnyR1Rank) && state.phase === 'lobby';
      const canStartR3 = (state.round2Completed || hasAnyR2Rank) && state.phase === 'lobby';

      const r2Btn = document.getElementById('btnAdminRound2');
      r2Btn.disabled = !canStartR2;
      r2Btn.classList.toggle('active', canStartR2);

      const r3Btn = document.getElementById('btnAdminRound3');
      if (r3Btn) {
        r3Btn.disabled = !canStartR3;
        r3Btn.classList.toggle('gold-btn', canStartR3);
      }

      const backGarageBtn = document.getElementById('btnBackToGarage');
      if (backGarageBtn) backGarageBtn.classList.toggle('hidden', net.isAdminObserver);

      // 관리자 전용 실시간 경기 현황 중계 보드 (경기 진행 중일 때 표시)
      const monitorEl = document.getElementById('adminLiveMonitor');
      if (monitorEl) {
        if (state.phase !== 'lobby' && state.rooms && state.rooms.length > 0) {
          monitorEl.classList.remove('hidden');
          monitorEl.innerHTML = `<div class="mon-title">📡 ${state.phase === 'round3' ? '3라운드 최종 결승' : (state.phase === 'round2' ? '2라운드 승강전' : '1라운드 예선')} 실시간 경기 현황</div>` +
            `<div class="mon-grid">` +
            state.rooms.map((rm) => {
              const list = rm.results || rm.players || [];
              const doneCnt = list.filter((x) => x.finished).length;
              return `<div class="mon-card"><strong>${rm.label}</strong> <span>(${doneCnt}/${list.length} 완주)</span>` +
                list.map((x, idx) => `<div class="mon-row">${idx + 1}. ${x.nickname} ${x.finished ? '✅' : '🏎️'}</div>`).join('') +
                `</div>`;
            }).join('') + `</div>`;
        } else {
          monitorEl.classList.add('hidden');
        }
      }

      document.getElementById('lobbyPhaseHint').textContent = state.phase !== 'lobby'
        ? '🏎️ 현재 경기가 진행 중입니다! 오래 걸리는 학생이 있으면 [진행 경기 강제 종료]로 현재 시점 기록을 확정하세요.'
        : (state.round3Completed
          ? '🏆 3라운드 최종 결승 완료! [시상식 열기] 버튼으로 폭죽과 함께 화려한 트로피 시상식을 열어 보세요!'
          : (canStartR3
            ? '🔥 2라운드 승강전 완료! 각 팀 1등 승격·꼴찌 강등 배정이 끝났습니다. 이제 3라운드 이집트 사막 최종 결승을 시작하세요!'
            : (canStartR2
              ? '✅ 1라운드 완료! 이제 1등끼리, 2등끼리 모여 2라운드 북극 오로라 리그를 시작할 수 있습니다.'
              : '모든 학생이 입장하면 교사(관리자)가 1라운드 시작 버튼을 눌러 랜덤 조 편성으로 경기를 시작합니다.')));

      const grid = document.getElementById('lobbyGrid');
      grid.innerHTML = '';
      const sorted = [...state.players].sort((a, b) => (a.round1Rank || 99) - (b.round1Rank || 99));
      sorted.forEach((p) => {
        const bSpec = KART_BODIES.find((b) => b.id === p.bodyId) || KART_BODIES[0];
        const card = document.createElement('div');
        card.className = 'student-card' + (p.id === net.myId ? ' me' : '');
        const rankBadge = p.round1Rank
          ? `<span class="rank-pill r${p.round1Rank}">1R ${p.round1Rank}등</span>`
          : `<span class="ready-pill">준비완료</span>`;
        let promoBadge = '';
        if (p.round3Tier && p.promoStatus === 'up') promoBadge = `<span class="promo-pill promo-up">🔺 ${p.round3Tier}리그 승격</span>`;
        else if (p.round3Tier && p.promoStatus === 'down') promoBadge = `<span class="promo-pill promo-down">🔻 ${p.round3Tier}리그 강등</span>`;
        else if (p.round3Tier && p.round2Rank) promoBadge = `<span class="promo-pill promo-stay">${p.round3Tier}리그 유지</span>`;
        const r2Badge = (p.round2Rank ? `<span class="rank-pill final">2R ${p.round2Rank}등</span>` : '') + promoBadge + (p.round3Rank ? `<span class="rank-pill r${p.round3Rank}">3R ${p.round3Rank}등</span>` : '');
        const kickBtn = (net.isAdmin && p.id !== net.myId)
          ? `<button class="kick-btn" data-id="${p.id}" title="퇴장">×</button>`
          : '';
        card.innerHTML = `
          <div class="sc-top">
            <span class="dot" style="background:${p.color}"></span>
            <strong class="sc-name">${p.nickname}${p.id === net.myId ? ' (나)' : ''}</strong>
            ${kickBtn}
          </div>
          <div class="sc-bot">
            <span class="sc-kart">${bSpec.name}</span>
            <span>${rankBadge}${r2Badge}</span>
          </div>
        `;
        grid.appendChild(card);
      });

      grid.querySelectorAll('.kick-btn').forEach((btn) => {
        btn.addEventListener('click', () => net.kickPlayer(btn.dataset.id));
      });
    }

    function enterGarage() {
      mode = 'garage';
      clearRaceEntities();
      garageGroup.visible = true;
      scene.background = new THREE.Color(0x0b101b);
      scene.fog = null;
      hemiLight.intensity = 1.05;
      dirLight.intensity = 1.1;
      dirLight.color.setHex(0xffffff);
      document.getElementById('garageScreen').classList.remove('hidden');
      document.getElementById('lobbyScreen').classList.add('hidden');
      document.getElementById('raceHUD').classList.add('hidden');
      document.getElementById('resultsScreen').classList.add('hidden');
      document.getElementById('ceremonyScreen').classList.add('hidden'); stopCeremonyFireworks();
      document.getElementById('countdownOverlay').classList.add('hidden');
      document.getElementById('blizzardOverlay').classList.add('hidden');
      document.getElementById('boostLinesOverlay').classList.add('hidden');
      document.getElementById('sandstormOverlay').classList.add('hidden');
      blizzardTimer = 0;
      soundFx.stopBgm();
      syncGaragePreview();
      renderGarageUI();
    }

    function enterLobbyView() {
      mode = 'lobby';
      clearRaceEntities();
      garageGroup.visible = true;
      scene.background = new THREE.Color(0x0b101b);
      scene.fog = null;
      document.getElementById('garageScreen').classList.add('hidden');
      document.getElementById('lobbyScreen').classList.remove('hidden');
      document.getElementById('raceHUD').classList.add('hidden');
      document.getElementById('resultsScreen').classList.add('hidden');
      document.getElementById('ceremonyScreen').classList.add('hidden');
      document.getElementById('countdownOverlay').classList.add('hidden');
      document.getElementById('blizzardOverlay').classList.add('hidden');
      document.getElementById('boostLinesOverlay').classList.add('hidden');
      document.getElementById('sandstormOverlay').classList.add('hidden');
      blizzardTimer = 0;
      soundFx.stopBgm();
    }

    function clearRaceEntities() {
      if (currentTrack) {
        scene.remove(currentTrack.group);
        currentTrack = null;
      }
      racers.forEach((r) => scene.remove(r.kart.group));
      racers = [];
      remotePeers.forEach((p) => scene.remove(p.kart.group));
      remotePeers.clear();
      playerController = null;
      itemSystem.clear();
    }

    // === 3. 방 배정 기반 레이스 시작 ===
    function startRoomRace(payload) {
      soundFx.ensure();
      currentRoomMeta = payload;
      playerChoice.trackKey = payload.trackKey;
      clearRaceEntities();
      garageGroup.visible = false;
      blizzardTimer = 0;

      document.getElementById('blizzardOverlay').classList.add('hidden');
      document.getElementById('boostLinesOverlay').classList.add('hidden');
      document.getElementById('sandstormOverlay').classList.add('hidden');
      document.getElementById('garageScreen').classList.add('hidden');
      document.getElementById('lobbyScreen').classList.add('hidden');
      document.getElementById('resultsScreen').classList.add('hidden');
      document.getElementById('ceremonyScreen').classList.add('hidden');
      document.getElementById('raceHUD').classList.remove('hidden');

      const cfg = TRACK_CONFIGS[payload.trackKey];
      scene.background = new THREE.Color(cfg.skyColor);
      scene.fog = payload.trackKey === 'egypt_desert' ? new THREE.Fog(cfg.fogColor, 420, 1550) : new THREE.Fog(cfg.fogColor, 190, 560);

      if (payload.trackKey === 'meadow_castle') {
        hemiLight.intensity = 0.92;
        dirLight.intensity = 1.1;
        dirLight.color.setHex(0xfffbeb);
        currentTrack = new MeadowCastleTrack(cfg, registry);
      } else if (payload.trackKey === 'egypt_desert') {
        hemiLight.intensity = 0.96;
        dirLight.intensity = 1.18;
        dirLight.color.setHex(0xfff3d1);
        currentTrack = new EgyptDesertTrack(cfg, registry);
      } else {
        hemiLight.intensity = 0.55;
        dirLight.intensity = 0.72;
        dirLight.color.setHex(0xbae6fd);
        currentTrack = new ArcticAuroraTrack(cfg, registry);
      }
      scene.add(currentTrack.group);

      const laneOffsets = [-7.2, -3.6, 0, 3.6, 7.2];
      payload.roster.forEach((member, idx) => {
        const bSpec = KART_BODIES.find((b) => b.id === member.bodyId) || KART_BODIES[0];
        const tSpec = KART_TIRES.find((t) => t.id === member.tireId) || KART_TIRES[0];
        const vis = new KartVisual(registry, {
          bodyId: bSpec.id,
          tireId: tSpec.id,
          color: member.color,
          nickname: member.nickname,
          showName: true
        });
        scene.add(vis.group);

        if (member.id === net.myId) {
          playerController = new KartController(vis, soundFx, {
            isAI: false,
            nickname: member.nickname,
            bodySpec: bSpec,
            tireSpec: tSpec,
            color: member.color,
            gridSlot: member.gridSlot !== undefined ? member.gridSlot : idx,
            onItemPickup: showItemPickupBanner
          });
          playerController.playerId = member.id;
          playerController.attachTrack(currentTrack, itemSystem);
          racers.push(playerController);
        } else if (net.isOnline) {
          // 온라인 모드: 서버에서 수신한 위치로 부드럽게 보간되는 원격 카트
          const backT = (1 - 0.008) % 1;
          const f = currentTrack.math.getFrameAt(backT);
          const startPos = f.pos.clone().addScaledVector(f.right, laneOffsets[idx % 5]);
          vis.group.position.copy(startPos);
          const remote = {
            id: member.id,
            isRemote: true,
            isAI: false,
            nickname: member.nickname,
            bodySpec: bSpec,
            color: member.color,
            kart: vis,
            pos: startPos.clone(),
            targetPos: startPos.clone(),
            yaw: Math.atan2(f.tangent.x, f.tangent.z),
            targetYaw: Math.atan2(f.tangent.x, f.tangent.z),
            lap: 1,
            totalProgress: 0,
            rank: idx + 1,
            finishTime: null,
            boost: false,
            shielded: false,
            frozen: false,
            shrunk: false
          };
          remotePeers.set(member.id, remote);
        } else {
          // 24명 교실 시뮬레이터 모드: 같은 방에 배정된 학급 친구 AI 4명
          const ctrl = new KartController(vis, soundFx, {
            isAI: true,
            nickname: member.nickname,
            bodySpec: bSpec,
            tireSpec: tSpec,
            color: member.color,
            gridSlot: member.gridSlot !== undefined ? member.gridSlot : idx,
            aiSkill: 0.90 + (idx % 4) * 0.022,
            aiLaneOffset: laneOffsets[idx % 5] * 0.85
          });
          ctrl.playerId = member.id;
          ctrl.attachTrack(currentTrack, itemSystem);
          racers.push(ctrl);
        }
      });

      document.getElementById('trackTitle').textContent = `${payload.label} · ${cfg.name}`;
      document.getElementById('trackSub').textContent = `참가자 ${payload.roster.length}명 · 3바퀴 완주`;
      document.getElementById('btnHudForceFinish').classList.toggle('hidden', !net.isAdmin);

      mode = 'countdown';
      countdownVal = 3;
      countdownTimer = 1.0;
      const cdEl = document.getElementById('countdownOverlay');
      cdEl.textContent = '3';
      cdEl.classList.remove('hidden');
      soundFx.playBeep(false);
      soundFx.startBgm(payload.trackKey);
    }

    function handleForceFinish(serverSummary) {
      if (mode !== 'racing' && mode !== 'countdown') return;
      const nowTime = playerController ? playerController.raceTime : 0;
      racers.forEach((r) => {
        if (!r.finished) {
          r.finished = true;
          r.finishTime = nowTime;
          r.forcedFinish = true;
        }
      });
      document.getElementById('countdownOverlay').classList.add('hidden');
      showToast('⏹️ 관리자가 경기를 종료했습니다. 현재 시점으로 기록이 확정됩니다.');
      showResults(true, serverSummary);
    }

    function showResults(wasForced = false, serverSummary = null) {
      mode = 'results';
      const allEntries = [...racers, ...Array.from(remotePeers.values())];
      const sorted = allEntries.sort((a, b) => b.totalProgress - a.totalProgress);

      const resultsPayload = serverSummary && serverSummary.results
        ? serverSummary.results.map((r) => ({
            id: r.id,
            nickname: r.nickname,
            bodyName: (KART_BODIES.find((b) => b.id === r.bodyId) || KART_BODIES[0]).name,
            color: r.color,
            rank: r.rank,
            finishTime: r.finishTime,
            forcedFinish: !!r.forcedFinish
          }))
        : sorted.map((r, i) => ({
            id: r.playerId || r.id,
            nickname: r.nickname,
            bodyName: r.bodySpec.name,
            color: r.color,
            rank: i + 1,
            finishTime: r.finishTime || (wasForced ? (playerController ? playerController.raceTime : 0) : null),
            forcedFinish: !!r.forcedFinish || (wasForced && !r.finishTime)
          }));

      if (currentRoomMeta) {
        if (!wasForced) net.sendFinish(playerController ? playerController.finishTime : 0);
        net.reportSimRoomResults(currentRoomMeta.round, currentRoomMeta.roomId, resultsPayload);
        if (!net.isOnline && currentRoomMeta.round === 3) {
          latestCeremonyWinners = net.simCeremonyWinners || [];
        }
      }

      document.getElementById('resultsTitle').textContent =
        currentRoomMeta && (currentRoomMeta.round === 2 || currentRoomMeta.round === 3)
          ? `🏆 ${currentRoomMeta.label} 최종 순위${wasForced ? ' (관리자 종료)' : ''}`
          : `🏁 ${currentRoomMeta ? currentRoomMeta.label : '1라운드'} 경기 결과${wasForced ? ' (관리자 종료)' : ''}`;

      const tbody = document.getElementById('resultsBody');
      tbody.innerHTML = '';
      resultsPayload.forEach((res) => {
        const tr = document.createElement('tr');
        const isMe = res.id === net.myId;
        if (isMe) tr.className = 'me-row';
        const timeStr = res.finishTime
          ? `${Number(res.finishTime).toFixed(2)}초${res.forcedFinish ? ' (종료시점)' : ''}`
          : '주행 중';
        tr.innerHTML = `
          <td><strong>${res.rank}등</strong></td>
          <td><span class="dot" style="background:${res.color}"></span>${res.nickname}${isMe ? ' (나)' : ''}</td>
          <td>${res.bodyName}</td>
          <td>${timeStr}</td>
        `;
        tbody.appendChild(tr);
      });

      const rNum = currentRoomMeta ? currentRoomMeta.round : 1;
      const isFinalRound = rNum === 3;
      document.getElementById('resultsSub').textContent = isFinalRound
        ? '🏆 모든 리그의 3라운드 최종 결승이 완료되었습니다! 화려한 트로피 시상식으로 이동하세요!'
        : (rNum === 2
          ? '🔥 2라운드 완료! 대기실로 돌아가면 각 팀 1등 승격 · 꼴찌 강등 배정 후 3라운드 최종 결승을 시작합니다!'
          : '전원 대기실로 돌아가면 1등끼리, 2등끼리 모여 2라운드 북극 오로라 리그를 진행합니다!');

      document.getElementById('btnOpenCeremony').classList.toggle('hidden', !isFinalRound);
      document.getElementById('resultsScreen').classList.remove('hidden');
    }


    let fireworksRaf = null;
    function stopCeremonyFireworks() {
      if (fireworksRaf) {
        cancelAnimationFrame(fireworksRaf);
        fireworksRaf = null;
      }
    }
    function startCeremonyFireworks() {
      stopCeremonyFireworks();
      const canvas = document.getElementById('ceremonyFireworks');
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      const resize = () => {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
      };
      resize();

      const palette = ['#fde047', '#f97316', '#ec4899', '#38bdf8', '#34d399', '#c084fc', '#ffffff'];
      const sparks = [];
      const confetti = Array.from({ length: 75 }, () => ({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        w: 6 + Math.random() * 7,
        h: 4 + Math.random() * 5,
        vy: 1.2 + Math.random() * 2.2,
        vx: (Math.random() - 0.5) * 1.4,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.14,
        col: palette[Math.floor(Math.random() * palette.length)]
      }));

      function spawnBurst() {
        const bx = canvas.width * (0.14 + Math.random() * 0.72);
        const by = canvas.height * (0.12 + Math.random() * 0.44);
        const col1 = palette[Math.floor(Math.random() * palette.length)];
        const col2 = palette[Math.floor(Math.random() * palette.length)];
        const count = 42;
        for (let i = 0; i < count; i++) {
          const ang = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.15;
          const spd = 2.2 + Math.random() * 5.4;
          sparks.push({
            x: bx, y: by,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd,
            life: 1.0,
            decay: 0.012 + Math.random() * 0.014,
            size: 2.2 + Math.random() * 2.8,
            col: i % 2 === 0 ? col1 : col2
          });
        }
      }

      spawnBurst();
      setTimeout(spawnBurst, 320);
      let frame = 0;

      function tick() {
        if (document.getElementById('ceremonyScreen').classList.contains('hidden')) {
          stopCeremonyFireworks();
          return;
        }
        ctx.fillStyle = 'rgba(11, 16, 27, 0.22)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        frame++;
        if (frame % 38 === 0) spawnBurst();

        // 반짝이는 폭죽 불꽃 파티클
        for (let i = sparks.length - 1; i >= 0; i--) {
          const s = sparks[i];
          s.x += s.vx;
          s.y += s.vy;
          s.vy += 0.065;
          s.vx *= 0.985;
          s.life -= s.decay;
          if (s.life <= 0) { sparks.splice(i, 1); continue; }
          ctx.save();
          ctx.globalAlpha = s.life;
          ctx.fillStyle = s.col;
          ctx.shadowColor = s.col;
          ctx.shadowBlur = 12;
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.size * s.life, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        // 흩날리는 황금·컬러 꽃가루(콘페티)
        confetti.forEach((c) => {
          c.x += c.vx + Math.sin(frame * 0.04 + c.rot) * 0.6;
          c.y += c.vy;
          c.rot += c.vrot;
          if (c.y > canvas.height + 20) { c.y = -15; c.x = Math.random() * canvas.width; }
          ctx.save();
          ctx.translate(c.x, c.y);
          ctx.rotate(c.rot);
          ctx.fillStyle = c.col;
          ctx.fillRect(-c.w * 0.5, -c.h * 0.5, c.w, c.h);
          ctx.restore();
        });

        fireworksRaf = requestAnimationFrame(tick);
      }
      fireworksRaf = requestAnimationFrame(tick);
    }

    function showCeremonyScreen() {
      document.getElementById('resultsScreen').classList.add('hidden');
      document.getElementById('lobbyScreen').classList.add('hidden');
      const winners = latestCeremonyWinners.length ? latestCeremonyWinners : (net.simCeremonyWinners || []);
      const grand = winners.find((w) => w.isGrandChampion) || winners[0];
      const others = winners.filter((w) => w !== grand);

      const grandBox = document.getElementById('grandChampionBox');
      if (grand) {
        const bSpec = KART_BODIES.find((b) => b.id === grand.bodyId) || KART_BODIES[0];
        const tStr = grand.finishTime ? `${Number(grand.finishTime).toFixed(2)}초` : '완주';
        grandBox.innerHTML = `
          <div class="grand-crown">👑 🏆 👑</div>
          <div class="grand-badge">최고 대상 · ${grand.leagueLabel} 우승</div>
          <div class="grand-name"><span class="dot" style="background:${grand.color}; width:14px; height:14px;"></span>${grand.nickname}${grand.id === net.myId ? ' (나!)' : ''}</div>
          <div class="grand-meta">${bSpec.name} · 기록 ${tStr}</div>
        `;
      }

      const listEl = document.getElementById('leagueWinnersGrid');
      listEl.innerHTML = '';
      const trophies = ['🥈', '🥉', '🏅', '🎖️', '⭐'];
      others.forEach((w, idx) => {
        const bSpec = KART_BODIES.find((b) => b.id === w.bodyId) || KART_BODIES[0];
        const tStr = w.finishTime ? `${Number(w.finishTime).toFixed(2)}초` : '완주';
        const card = document.createElement('div');
        card.className = 'trophy-card' + (w.id === net.myId ? ' me' : '');
        card.innerHTML = `
          <div class="tc-icon">${trophies[idx % trophies.length]}</div>
          <div class="tc-league">${w.leagueLabel} 1등</div>
          <div class="tc-name"><span class="dot" style="background:${w.color}"></span>${w.nickname}${w.id === net.myId ? ' (나)' : ''}</div>
          <div class="tc-meta">${bSpec.name} · ${tStr}</div>
        `;
        listEl.appendChild(card);
      });

      soundFx.stopBgm();
      soundFx.playFanfare();
      document.getElementById('ceremonyScreen').classList.remove('hidden');
      startCeremonyFireworks();
    }

    // === 버튼 이벤트 ===
    document.getElementById('btnGarageAdminLogin').addEventListener('click', () => {
      soundFx.ensure();
      const pin = document.getElementById('garageAdminPin').value.trim();
      if (!pin) { showToast('관리자 PIN 번호(기본 1234)를 입력해 주세요.'); return; }
      net.connect(playerChoice, pin);
    });
    document.getElementById('btnEnterLobby').addEventListener('click', () => {
      soundFx.ensure();
      if (!net.socket && net.simPlayers.length === 0) {
        net.connect(playerChoice);
      } else {
        net.updateProfile(playerChoice);
      }
      enterLobbyView();
    });
    document.getElementById('btnBackToGarage').addEventListener('click', enterGarage);
    document.getElementById('btnAdminAuth').addEventListener('click', () => {
      const pin = document.getElementById('adminPinInput').value.trim();
      net.authAdmin(pin);
    });
    document.getElementById('btnAdminRound1').addEventListener('click', () => net.startRound(1));
    document.getElementById('btnAdminRound2').addEventListener('click', () => net.startRound(2));
    document.getElementById('btnAdminRound3').addEventListener('click', () => net.startRound(3));
    document.getElementById('btnAdminReset').addEventListener('click', () => {
      net.resetTournament();
      showToast('🔄 토너먼트 기록이 초기화되었습니다.');
    });
    document.getElementById('btnReturnLobby').addEventListener('click', () => net.returnToLobby());
    document.getElementById('btnOpenCeremony').addEventListener('click', showCeremonyScreen);
    document.getElementById('btnLobbyCeremony').addEventListener('click', () => { net.openCeremonyForAll(); showCeremonyScreen(); });
    document.getElementById('btnCeremonyLobby').addEventListener('click', () => net.returnToLobby());
    document.getElementById('btnHudForceFinish').addEventListener('click', () => net.forceFinishRound());
    document.getElementById('btnAdminForceLobby').addEventListener('click', () => net.forceFinishRound());
    document.getElementById('btnHudLobby').addEventListener('click', () => net.returnToLobby());

    function toggleCamera() {
      cameraMode = cameraMode === 'follow' ? 'overview' : 'follow';
      const btn = document.getElementById('btnCam');
      btn.textContent = cameraMode === 'follow' ? '시점: 주행 (C)' : '시점: 전체 조감도 (C)';
      btn.classList.toggle('active', cameraMode === 'overview');
      document.getElementById('overviewHint').classList.toggle('hidden', cameraMode !== 'overview');
    }
    document.getElementById('btnCam').addEventListener('click', toggleCamera);
    document.getElementById('btnReset').addEventListener('click', () => {
      if (playerController) playerController.respawnOnTrack(false);
    });
    document.getElementById('btnMute').addEventListener('click', (e) => {
      const m = soundFx.toggleMute();
      e.target.textContent = m ? '소리: 꺼짐' : '소리: 켜짐';
    });
    document.getElementById('btnBgm').addEventListener('click', (e) => {
      const on = soundFx.toggleBgm();
      e.target.textContent = on ? 'BGM: 켜짐' : 'BGM: 꺼짐';
    });
    document.getElementById('btnQuality').addEventListener('click', () => {
      lowQuality = !lowQuality;
      applyQualityMode();
      showToast(lowQuality ? '⚡ 저사양(크롬북 최적화) 모드가 적용되었습니다.' : '✨ 일반 고화질 모드가 적용되었습니다.');
    });

    function triggerPlayerItem() {
      if (mode === 'racing' && playerController && playerController.heldItem && playerController.itemReadyTimer <= 0) {
        const it = playerController.heldItem;
        document.getElementById('itemPickupBanner').classList.add('hidden');
        itemSystem.useItem(playerController, racers);
        net.sendItemEvent({ type: it.id, nickname: playerController.nickname, rank: playerController.rank });
      }
    }
    document.getElementById('itemSlotBtn').addEventListener('click', triggerPlayerItem);

    // 키보드 입력
    window.addEventListener('keydown', (e) => {
      if (document.activeElement && document.activeElement.tagName === 'INPUT') return;
      if (e.code === 'ArrowUp' || e.code === 'KeyW') input.up = true;
      if (e.code === 'ArrowDown' || e.code === 'KeyS') input.down = true;
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') input.left = true;
      if (e.code === 'ArrowRight' || e.code === 'KeyD') input.right = true;
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') input.drift = true;
      if (e.code === 'Space' || e.code === 'KeyE') {
        if (mode === 'racing') {
          e.preventDefault();
          triggerPlayerItem();
        }
      }
      if (e.code === 'KeyR' && mode === 'racing' && playerController) playerController.respawnOnTrack(false);
      if (e.code === 'KeyC' && mode === 'racing') toggleCamera();
    });
    window.addEventListener('keyup', (e) => {
      if (e.code === 'ArrowUp' || e.code === 'KeyW') input.up = false;
      if (e.code === 'ArrowDown' || e.code === 'KeyS') input.down = false;
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') input.left = false;
      if (e.code === 'ArrowRight' || e.code === 'KeyD') input.right = false;
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') input.drift = false;
    });

    // 조감도 드래그/줌
    renderer.domElement.addEventListener('pointerdown', (e) => {
      soundFx.ensure();
      if (cameraMode === 'overview' && (mode === 'racing' || mode === 'countdown')) {
        dragging = true;
        lastMouse = { x: e.clientX, y: e.clientY };
      }
    });
    window.addEventListener('pointermove', (e) => {
      if (!dragging || cameraMode !== 'overview') return;
      orbitYaw -= (e.clientX - lastMouse.x) * 0.006;
      orbitPitch = Math.max(0.35, Math.min(1.42, orbitPitch + (e.clientY - lastMouse.y) * 0.005));
      lastMouse = { x: e.clientX, y: e.clientY };
    });
    window.addEventListener('pointerup', () => { dragging = false; });
    renderer.domElement.addEventListener('wheel', (e) => {
      if (cameraMode !== 'overview' || mode === 'garage' || mode === 'lobby') return;
      orbitDist = Math.max(95, Math.min(360, orbitDist + e.deltaY * 0.14));
    }, { passive: true });

    // 터치 컨트롤
    const bindTouch = (id, key) => {
      const el = document.getElementById(id);
      if (!el) return;
      const on = (ev) => { ev.preventDefault(); soundFx.ensure(); input[key] = true; };
      const off = (ev) => { ev.preventDefault(); input[key] = false; };
      el.addEventListener('pointerdown', on);
      el.addEventListener('pointerup', off);
      el.addEventListener('pointerleave', off);
      el.addEventListener('pointercancel', off);
    };
    bindTouch('tcLeft', 'left');
    bindTouch('tcRight', 'right');
    bindTouch('tcUp', 'up');
    bindTouch('tcDown', 'down');
    bindTouch('tcDrift', 'drift');
    document.getElementById('tcItem').addEventListener('pointerdown', (ev) => {
      ev.preventDefault();
      triggerPlayerItem();
    });

    const miniCanvas = document.getElementById('minimap');
    const miniCtx = miniCanvas.getContext('2d');
    function drawMinimap() {
      if (!currentTrack) return;
      const w = miniCanvas.width, h = miniCanvas.height;
      miniCtx.clearRect(0, 0, w, h);

      const b = currentTrack.math.bounds;
      const pad = 16;
      const spanX = Math.max(1, b.maxX - b.minX);
      const spanZ = Math.max(1, b.maxZ - b.minZ);
      const scale = Math.min((w - pad * 2) / spanX, (h - pad * 2) / spanZ);
      const ox = (w - spanX * scale) * 0.5 - b.minX * scale;
      const oz = (h - spanZ * scale) * 0.5 - b.minZ * scale;

      miniCtx.strokeStyle = playerChoice.trackKey === 'arctic_aurora' ? '#38bdf8' : (playerChoice.trackKey === 'egypt_desert' ? '#f59e0b' : '#cbd5e1');
      miniCtx.lineWidth = 6;
      miniCtx.beginPath();
      currentTrack.math.samples.forEach((s, i) => {
        const x = s.pos.x * scale + ox, y = s.pos.z * scale + oz;
        if (i === 0) miniCtx.moveTo(x, y); else miniCtx.lineTo(x, y);
      });
      miniCtx.closePath();
      miniCtx.stroke();
      if (currentTrack.altSamples && currentTrack.altSamples.length > 1) {
        miniCtx.beginPath();
        currentTrack.altSamples.forEach((pt, i) => {
          const x = pt.x * scale + ox, y = pt.z * scale + oz;
          if (i === 0) miniCtx.moveTo(x, y); else miniCtx.lineTo(x, y);
        });
        miniCtx.stroke();
      }

      const allEntries = [...racers, ...Array.from(remotePeers.values())];
      allEntries.forEach((r) => {
        const isMe = (r === playerController);
        const kx = r.pos.x * scale + ox;
        const ky = r.pos.z * scale + oz;
        miniCtx.fillStyle = r.color;
        miniCtx.strokeStyle = isMe ? '#ffffff' : '#0f172a';
        miniCtx.lineWidth = isMe ? 2.5 : 1.5;
        miniCtx.beginPath();
        miniCtx.arc(kx, ky, isMe ? 6.0 : 4.2, 0, Math.PI * 2);
        miniCtx.fill();
        miniCtx.stroke();
      });
    }

    window.addEventListener('resize', () => {
      const w = container.clientWidth, h = container.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });

    enterGarage();

    const clock = new THREE.Clock();
    const camPos = new THREE.Vector3();
    const camLook = new THREE.Vector3();

    function animate() {
      requestAnimationFrame(animate);
      const dt = Math.min(0.05, clock.getDelta());
      const elapsed = clock.elapsedTime;

      if (mode === 'garage' || mode === 'lobby') {
        previewKart.group.rotation.y += dt * 0.65;
        camera.position.set(1.6, 3.8, 9.6);
        camera.lookAt(1.6, 1.0, 0);
        renderer.render(scene, camera);
        return;
      }

      if (currentTrack) currentTrack.update(dt, elapsed);

      if (mode === 'countdown') {
        countdownTimer -= dt;
        const cdEl = document.getElementById('countdownOverlay');
        if (countdownTimer <= 0) {
          countdownVal -= 1;
          if (countdownVal > 0) {
            cdEl.textContent = String(countdownVal);
            countdownTimer = 1.0;
            soundFx.playBeep(false);
          } else {
            cdEl.textContent = 'GO!';
            soundFx.playBeep(true);
            mode = 'racing';
            if (input.up && playerController) {
              playerController.boostTimer = 1.5;
              soundFx.playBoost();
              showToast('🔥 스타트 부스트 성공!');
            }
            setTimeout(() => cdEl.classList.add('hidden'), 650);
          }
        }
      }

      const raceActive = (mode === 'racing' || mode === 'results');
      racers.forEach((r) => r.update(dt, r.isAI ? null : input, racers, raceActive));
      if (raceActive) itemSystem.update(dt, racers);

      // 온라인 원격 카트 부드러운 보간
      remotePeers.forEach((p) => {
        p.pos.lerp(p.targetPos, Math.min(1, dt * 12));
        p.yaw += (p.targetYaw - p.yaw) * Math.min(1, dt * 12);
        p.kart.group.position.copy(p.pos);
        p.kart.group.rotation.y = p.yaw;
        p.kart.setVisualState(0, p.boost, { shielded: p.shielded, frozen: p.frozen, shrunk: p.shrunk });
      });

      // 내 위치 온라인 브로드캐스팅 (20Hz)
      if (raceActive && playerController && net.isOnline) {
        net.sendRaceState({
          x: playerController.pos.x,
          y: playerController.pos.y,
          z: playerController.pos.z,
          yaw: playerController.yaw,
          lap: playerController.lap,
          totalProgress: playerController.totalProgress,
          boost: playerController.boostTimer > 0,
          shielded: playerController.shieldTimer > 0,
          frozen: playerController.freezeTimer > 0,
          shrunk: playerController.shrinkTimer > 0
        });
      }

      const allEntries = [...racers, ...Array.from(remotePeers.values())];
      const sorted = allEntries.sort((a, b) => b.totalProgress - a.totalProgress);
      sorted.forEach((r, idx) => { r.rank = idx + 1; });

      if (blizzardTimer > 0) {
        blizzardTimer = Math.max(0, blizzardTimer - dt);
        if (blizzardTimer === 0) document.getElementById('blizzardOverlay').classList.add('hidden');
      }
      // 부스터 방사형 황금 스피드라인 연출(image_1b5f9d) & 다이나믹 FOV + 모래폭풍 시야 흐림
      if (playerController) {
        const boosting = playerController.boostTimer > 0 && mode === 'racing';
        document.getElementById('boostLinesOverlay').classList.toggle('hidden', !boosting);
        const targetFov = boosting ? 67 : 58;
        if (Math.abs(camera.fov - targetFov) > 0.1) {
          camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 8);
          camera.updateProjectionMatrix();
        }
        document.getElementById('sandstormOverlay').classList.toggle('hidden', !(playerController.inSandstorm && mode === 'racing'));
      } else {
        document.getElementById('boostLinesOverlay').classList.add('hidden');
        document.getElementById('sandstormOverlay').classList.add('hidden');
      }

      if (mode === 'racing' && playerController && playerController.finished) {
        showResults();
      }

      if (playerController) {
        if (cameraMode === 'follow') {
          const back = new THREE.Vector3(Math.sin(playerController.yaw), 0, Math.cos(playerController.yaw));
          const desired = playerController.pos.clone().addScaledVector(back, -12.5);
          desired.y = playerController.pos.y + 6.4;
          camPos.lerp(desired, Math.min(1, dt * 7.5));
          camera.position.copy(camPos);
          camLook.copy(playerController.pos).addScaledVector(back, 5.5);
          camLook.y += 1.5;
          camera.lookAt(camLook);
        } else {
          camera.position.set(
            Math.sin(orbitYaw) * Math.cos(orbitPitch) * orbitDist,
            Math.sin(orbitPitch) * orbitDist,
            5 + Math.cos(orbitYaw) * Math.cos(orbitPitch) * orbitDist
          );
          camera.lookAt(0, 0, 5);
        }

        document.getElementById('hudSpeed').textContent = Math.round(Math.abs(playerController.speed) * 3.2);
        document.getElementById('hudLap').textContent = `${playerController.lap} / ${playerController.maxLaps}`;
        document.getElementById('hudRank').textContent = `${playerController.rank} / ${allEntries.length}`;
        document.getElementById('hudTime').textContent = playerController.raceTime.toFixed(1) + 's';
        const st = document.getElementById('hudStatus');
        st.textContent = playerController.statusText;
        st.dataset.state = playerController.statusType;

        const itemBtn = document.getElementById('itemSlotBtn');
        const it = playerController.heldItem;
        if (it) {
          itemBtn.classList.add('has-item');
          itemBtn.style.borderColor = it.color;
          document.getElementById('itemIcon').textContent = it.icon;
          document.getElementById('itemName').textContent = it.name;
          document.getElementById('itemSub').textContent = '[Space] 눌러서 사용!';
        } else {
          itemBtn.classList.remove('has-item');
          itemBtn.style.borderColor = 'rgba(148,163,184,0.3)';
          document.getElementById('itemIcon').textContent = '?';
          document.getElementById('itemName').textContent = '아이템 없음';
          document.getElementById('itemSub').textContent = '물음표 상자를 통과하세요';
        }

        const lb = document.getElementById('liveBoard');
        lb.innerHTML = sorted.map((r, i) =>
          `<div class="lb-row${r === playerController ? ' me' : ''}"><span>${i + 1}</span><i style="background:${r.color}"></i><b>${r.nickname}</b><em>${r.lap}랩</em></div>`
        ).join('');
      }

      drawMinimap();
      renderer.render(scene, camera);
    }

    animate();
  }

  window.addEventListener('load', initApp);
})(window);
