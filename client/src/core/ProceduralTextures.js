// 코드 기반 프로시저럴 캔버스 텍스처 (별도 이미지 파일 없이 선명한 재질 표현)
(function (global) {
  function makeCanvas(w, h, drawFn) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');
    drawFn(ctx, w, h);
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    return tex;
  }

  const ProceduralTextures = {
    asphalt() {
      const tex = makeCanvas(256, 256, (ctx, w, h) => {
        ctx.fillStyle = '#3b4252';
        ctx.fillRect(0, 0, w, h);
        // 미세 노이즈
        for (let i = 0; i < 900; i++) {
          ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.08)';
          ctx.fillRect(Math.random() * w, Math.random() * h, 2, 2);
        }
        // 양쪽 연석 (레드/화이트)
        for (let y = 0; y < h; y += 32) {
          ctx.fillStyle = (y / 32) % 2 === 0 ? '#ef4444' : '#f8fafc';
          ctx.fillRect(0, y, 16, 32);
          ctx.fillRect(w - 16, y, 16, 32);
        }
        // 4차선 구분선 (중앙 실선 + 좌우 점선)
        ctx.fillStyle = 'rgba(250, 204, 21, 0.78)';
        ctx.fillRect(w / 2 - 3, 0, 6, h);
        ctx.fillStyle = 'rgba(255,255,255,0.65)';
        [w * 0.27, w * 0.73].forEach((lx) => {
          ctx.fillRect(lx - 2, 18, 4, 86);
          ctx.fillRect(lx - 2, 146, 4, 86);
        });
      });
      tex.repeat.set(1, 38);
      return tex;
    },

    iceRoad() {
      const tex = makeCanvas(256, 256, (ctx, w, h) => {
        const g = ctx.createLinearGradient(0, 0, w, 0);
        g.addColorStop(0, '#bae6fd');
        g.addColorStop(0.12, '#7dd3fc');
        g.addColorStop(0.5, '#38bdf8');
        g.addColorStop(0.88, '#7dd3fc');
        g.addColorStop(1, '#bae6fd');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
        // 빙판 균열/광택 선
        ctx.strokeStyle = 'rgba(255,255,255,0.38)';
        ctx.lineWidth = 2;
        for (let i = 0; i < 16; i++) {
          ctx.beginPath();
          const x = 24 + Math.random() * (w - 48);
          const y = Math.random() * h;
          ctx.moveTo(x, y);
          ctx.lineTo(x + (Math.random() - 0.5) * 45, y + (Math.random() - 0.5) * 55);
          ctx.stroke();
        }
        // 양쪽 눈 테두리
        ctx.fillStyle = '#e0f2fe';
        ctx.fillRect(0, 0, 18, h);
        ctx.fillRect(w - 18, 0, 18, h);
        // 4차선 빙판 네온 가이드 라인
        ctx.fillStyle = 'rgba(224,242,254,0.9)';
        ctx.fillRect(w / 2 - 3, 0, 6, h);
        ctx.fillStyle = 'rgba(224,242,254,0.65)';
        [w * 0.27, w * 0.73].forEach((lx) => {
          ctx.fillRect(lx - 2, 20, 4, 84);
          ctx.fillRect(lx - 2, 148, 4, 84);
        });
      });
      tex.repeat.set(1, 44);
      return tex;
    },

    grass() {
      const tex = makeCanvas(256, 256, (ctx, w, h) => {
        ctx.fillStyle = '#5bb949';
        ctx.fillRect(0, 0, w, h);
        for (let i = 0; i < 600; i++) {
          ctx.fillStyle = i % 3 === 0 ? '#6cd056' : '#4da63d';
          ctx.fillRect(Math.random() * w, Math.random() * h, 6, 6);
        }
        // 들꽃 점
        const flowers = ['#fef08a', '#ffffff', '#fda4af'];
        for (let i = 0; i < 55; i++) {
          ctx.fillStyle = flowers[i % flowers.length];
          ctx.beginPath();
          ctx.arc(Math.random() * w, Math.random() * h, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
      });
      tex.repeat.set(22, 22);
      return tex;
    },

    snowGround() {
      const tex = makeCanvas(256, 256, (ctx, w, h) => {
        ctx.fillStyle = '#d8ebfa';
        ctx.fillRect(0, 0, w, h);
        for (let i = 0; i < 500; i++) {
          ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.6)' : 'rgba(147,197,253,0.28)';
          ctx.beginPath();
          ctx.arc(Math.random() * w, Math.random() * h, 3 + Math.random() * 5, 0, Math.PI * 2);
          ctx.fill();
        }
      });
      tex.repeat.set(20, 20);
      return tex;
    },

    checker() {
      const tex = makeCanvas(128, 64, (ctx, w, h) => {
        const s = 16;
        for (let y = 0; y < h; y += s) {
          for (let x = 0; x < w; x += s) {
            ctx.fillStyle = ((x / s + y / s) % 2 === 0) ? '#ffffff' : '#111827';
            ctx.fillRect(x, y, s, s);
          }
        }
      });
      tex.repeat.set(2, 1);
      return tex;
    },

    questionMark() {
      const tex = makeCanvas(128, 128, (ctx, w, h) => {
        const g = ctx.createLinearGradient(0, 0, w, h);
        g.addColorStop(0, '#fbbf24');
        g.addColorStop(1, '#f59e0b');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 10;
        ctx.strokeRect(8, 8, w - 16, h - 16);
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 84px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('?', w / 2, h / 2 + 6);
      });
      return tex;
    },

    stoneBrick() {
      const tex = makeCanvas(256, 256, (ctx, w, h) => {
        ctx.fillStyle = '#8b929e';
        ctx.fillRect(0, 0, w, h);
        const rows = 8;
        const rowH = h / rows;
        for (let r = 0; r < rows; r++) {
          const offset = (r % 2) * 32;
          for (let x = -32; x < w + 32; x += 64) {
            const shade = 148 + Math.floor(Math.random() * 28);
            ctx.fillStyle = `rgb(${shade}, ${shade - 4}, ${shade - 10})`;
            ctx.fillRect(x + offset + 2, r * rowH + 2, 60, rowH - 4);
            // 상단 하이라이트 & 하단 음영
            ctx.fillStyle = 'rgba(255,255,255,0.14)';
            ctx.fillRect(x + offset + 2, r * rowH + 2, 60, 4);
            ctx.fillStyle = 'rgba(0,0,0,0.16)';
            ctx.fillRect(x + offset + 2, (r + 1) * rowH - 5, 60, 3);
          }
        }
      });
      tex.repeat.set(2, 2);
      return tex;
    },

    cobblestone() {
      const tex = makeCanvas(256, 256, (ctx, w, h) => {
        ctx.fillStyle = '#7c828d';
        ctx.fillRect(0, 0, w, h);
        for (let y = 0; y < h; y += 24) {
          const off = ((y / 24) % 2) * 14;
          for (let x = -14; x < w + 14; x += 28) {
            const v = 145 + Math.floor(Math.random() * 32);
            ctx.fillStyle = `rgb(${v}, ${v - 5}, ${v - 12})`;
            ctx.beginPath();
            ctx.roundRect(x + off + 2, y + 2, 24, 20, 5);
            ctx.fill();
          }
        }
      });
      tex.repeat.set(8, 8);
      return tex;
    },

    desertSand() {
      const tex = makeCanvas(256, 256, (ctx, w, h) => {
        ctx.fillStyle = '#e8c170';
        ctx.fillRect(0, 0, w, h);
        // 부드러운 모래결 파문
        ctx.strokeStyle = 'rgba(212, 163, 78, 0.45)';
        ctx.lineWidth = 4;
        for (let y = 10; y < h; y += 22) {
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.bezierCurveTo(w * 0.33, y - 6, w * 0.66, y + 6, w, y);
          ctx.stroke();
        }
        for (let i = 0; i < 450; i++) {
          ctx.fillStyle = i % 2 ? 'rgba(255,244,214,0.22)' : 'rgba(161,110,42,0.14)';
          ctx.fillRect(Math.random() * w, Math.random() * h, 3, 3);
        }
      });
      tex.repeat.set(28, 28);
      return tex;
    },

    desertRoad() {
      const tex = makeCanvas(256, 256, (ctx, w, h) => {
        ctx.fillStyle = '#cfa366';
        ctx.fillRect(0, 0, w, h);
        // 고대 사암 석판 타일 패턴
        const rows = 8;
        const rh = h / rows;
        for (let r = 0; r < rows; r++) {
          const off = (r % 2) * 32;
          for (let x = -32; x < w + 32; x += 64) {
            const tone = 196 + Math.floor(Math.random() * 22);
            ctx.fillStyle = `rgb(${tone}, ${tone - 36}, ${tone - 86})`;
            ctx.fillRect(x + off + 2, r * rh + 2, 60, rh - 4);
            ctx.strokeStyle = 'rgba(120, 74, 28, 0.35)';
            ctx.lineWidth = 2;
            ctx.strokeRect(x + off + 1, r * rh + 1, 62, rh - 2);
          }
        }
        // 양쪽 황금·터콰이즈 이집트풍 연석
        for (let y = 0; y < h; y += 32) {
          ctx.fillStyle = (y / 32) % 2 === 0 ? '#d97706' : '#0d9488';
          ctx.fillRect(0, y, 16, 32);
          ctx.fillRect(w - 16, y, 16, 32);
        }
        // 4차선 가이드 라인
        ctx.fillStyle = 'rgba(254, 240, 138, 0.85)';
        ctx.fillRect(w / 2 - 3, 0, 6, h);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
        [w * 0.27, w * 0.73].forEach((lx) => {
          ctx.fillRect(lx - 2, 20, 4, 84);
          ctx.fillRect(lx - 2, 148, 4, 84);
        });
      });
      tex.repeat.set(1, 56);
      return tex;
    },

    sandstoneBrick() {
      const tex = makeCanvas(256, 256, (ctx, w, h) => {
        ctx.fillStyle = '#d4a359';
        ctx.fillRect(0, 0, w, h);
        const rows = 8;
        const rh = h / rows;
        for (let r = 0; r < rows; r++) {
          const off = (r % 2) * 32;
          for (let x = -32; x < w + 32; x += 64) {
            const v = 200 + Math.floor(Math.random() * 24);
            ctx.fillStyle = `rgb(${v}, ${v - 42}, ${v - 98})`;
            ctx.fillRect(x + off + 2, r * rh + 2, 60, rh - 4);
            ctx.strokeStyle = 'rgba(110, 68, 24, 0.42)';
            ctx.lineWidth = 2;
            ctx.strokeRect(x + off + 1, r * rh + 1, 62, rh - 2);
          }
        }
        // 상형문자 느낌의 장식 띠
        ctx.fillStyle = 'rgba(120, 68, 20, 0.32)';
        for (let x = 12; x < w; x += 28) {
          ctx.fillRect(x, 120, 14, 4);
          ctx.beginPath();
          ctx.arc(x + 7, 136, 5, 0, Math.PI * 2);
          ctx.fill();
        }
      });
      tex.repeat.set(3, 3);
      return tex;
    },

    iceBrick() {
      const tex = makeCanvas(256, 256, (ctx, w, h) => {
        const g = ctx.createLinearGradient(0, 0, 0, h);
        g.addColorStop(0, '#e0f2fe');
        g.addColorStop(0.5, '#7dd3fc');
        g.addColorStop(1, '#38bdf8');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
        const rows = 8;
        const rowH = h / rows;
        for (let r = 0; r < rows; r++) {
          const off = (r % 2) * 32;
          for (let x = -32; x < w + 32; x += 64) {
            const alpha = 0.14 + Math.random() * 0.24;
            ctx.fillStyle = `rgba(255, 255, 255, ${alpha.toFixed(2)})`;
            ctx.fillRect(x + off + 2, r * rowH + 2, 60, rowH - 4);
            // 상단 빙정 하이라이트 & 이음새 음영
            ctx.fillStyle = 'rgba(255,255,255,0.45)';
            ctx.fillRect(x + off + 2, r * rowH + 2, 60, 3);
            ctx.strokeStyle = 'rgba(3, 105, 161, 0.42)';
            ctx.lineWidth = 2;
            ctx.strokeRect(x + off + 1, r * rowH + 1, 62, rowH - 2);
          }
        }
        // 대각선 결정 광택
        ctx.strokeStyle = 'rgba(255,255,255,0.42)';
        ctx.lineWidth = 3;
        for (let i = 0; i < 12; i++) {
          const sx = Math.random() * w, sy = Math.random() * h;
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.lineTo(sx + 22, sy - 22);
          ctx.stroke();
        }
      });
      tex.repeat.set(2, 2);
      return tex;
    },

    iceCrystalWall() {
      const tex = makeCanvas(256, 256, (ctx, w, h) => {
        const g = ctx.createLinearGradient(0, 0, w, h);
        g.addColorStop(0, '#0c4a6e');
        g.addColorStop(0.45, '#0284c7');
        g.addColorStop(0.75, '#4f46e5');
        g.addColorStop(1, '#0891b2');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
        // 다각형 수정 면(Facet) 패턴
        for (let i = 0; i < 40; i++) {
          const x = Math.random() * w;
          const y = Math.random() * h;
          const sz = 20 + Math.random() * 44;
          ctx.fillStyle = i % 3 === 0 ? 'rgba(165, 243, 252, 0.28)'
                        : i % 3 === 1 ? 'rgba(196, 181, 253, 0.24)'
                        : 'rgba(14, 165, 233, 0.30)';
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x + sz, y + sz * 0.35);
          ctx.lineTo(x + sz * 0.4, y + sz);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = 'rgba(224, 242, 254, 0.38)';
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }
      });
      tex.repeat.set(6, 18);
      return tex;
    },

    waterfall() {
      const tex = makeCanvas(128, 256, (ctx, w, h) => {
        const g = ctx.createLinearGradient(0, 0, w, 0);
        g.addColorStop(0, 'rgba(186, 230, 253, 0.55)');
        g.addColorStop(0.25, 'rgba(56, 189, 248, 0.88)');
        g.addColorStop(0.5, 'rgba(224, 242, 254, 0.95)');
        g.addColorStop(0.75, 'rgba(56, 189, 248, 0.88)');
        g.addColorStop(1, 'rgba(186, 230, 253, 0.55)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
        // 떨어지는 흰 물보라 줄기
        for (let i = 0; i < 36; i++) {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
          const x = 10 + Math.random() * (w - 20);
          const y = Math.random() * h;
          ctx.fillRect(x, y, 3 + Math.random() * 4, 24 + Math.random() * 48);
        }
      });
      tex.repeat.set(1, 3);
      return tex;
    },

    woodPlanks() {
      const tex = makeCanvas(256, 256, (ctx, w, h) => {
        ctx.fillStyle = '#8b5a2b';
        ctx.fillRect(0, 0, w, h);
        const planks = 8;
        const ph = h / planks;
        const shades = ['#9a6332', '#8c582b', '#a46b38', '#835126'];
        for (let i = 0; i < planks; i++) {
          const y = i * ph;
          ctx.fillStyle = shades[i % shades.length];
          ctx.fillRect(0, y + 2, w, ph - 4);
          // 나뭇결 라인
          ctx.strokeStyle = 'rgba(58, 32, 12, 0.25)';
          ctx.lineWidth = 1.5;
          for (let g = 0; g < 3; g++) {
            ctx.beginPath();
            ctx.moveTo(0, y + 7 + g * 8);
            ctx.bezierCurveTo(w * 0.33, y + 4 + g * 8, w * 0.66, y + 10 + g * 8, w, y + 7 + g * 8);
            ctx.stroke();
          }
          // 판자 사이 어두운 틈새
          ctx.fillStyle = '#4a2b13';
          ctx.fillRect(0, y, w, 3);
          // 양쪽 못(리벳) 디테일
          ctx.fillStyle = '#334155';
          [18, 34, w - 34, w - 18].forEach((nx) => {
            ctx.beginPath();
            ctx.arc(nx, y + ph * 0.5, 3, 0, Math.PI * 2);
            ctx.fill();
          });
        }
      });
      tex.repeat.set(1, 16);
      return tex;
    },

    lakeWater() {
      const tex = makeCanvas(256, 256, (ctx, w, h) => {
        const g = ctx.createLinearGradient(0, 0, w, h);
        g.addColorStop(0, '#06b6d4');
        g.addColorStop(0.5, '#0ea5e9');
        g.addColorStop(1, '#14b8a6');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
        // 물결 하이라이트 & 커스틱(빛망울)
        for (let i = 0; i < 42; i++) {
          const x = Math.random() * w;
          const y = Math.random() * h;
          const r = 10 + Math.random() * 22;
          ctx.strokeStyle = 'rgba(224, 242, 254, 0.34)';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.arc(x, y, r, 0, Math.PI * 1.4);
          ctx.stroke();
        }
        for (let i = 0; i < 65; i++) {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
          ctx.beginPath();
          ctx.ellipse(Math.random() * w, Math.random() * h, 9, 2.5, 0.2, 0, Math.PI * 2);
          ctx.fill();
        }
      });
      tex.repeat.set(5, 5);
      return tex;
    },

    mudPuddle() {
      const tex = makeCanvas(256, 256, (ctx, w, h) => {
        ctx.clearRect(0, 0, w, h);
        // 불규칙한 진흙 외곽 블롭
        const blobs = [
          [128, 128, 92, 76, 0.1],
          [82, 108, 48, 38, -0.3],
          [176, 146, 52, 36, 0.4],
          [116, 178, 46, 30, 0.2],
          [158, 86, 40, 28, -0.2]
        ];
        ctx.fillStyle = '#5c3a1e';
        blobs.forEach(([x, y, rx, ry, rot]) => {
          ctx.beginPath();
          ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
          ctx.fill();
        });
        // 안쪽 진한 젖은 진흙 층
        ctx.fillStyle = '#452811';
        ctx.beginPath();
        ctx.ellipse(128, 128, 70, 54, 0.15, 0, Math.PI * 2);
        ctx.fill();
        // 바퀴 자국 & 진흙 소용돌이
        ctx.strokeStyle = '#7c4f2b';
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.arc(128, 128, 48, 0.3, 2.5);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(128, 128, 28, 3.3, 5.6);
        ctx.stroke();
        // 젖은 광택 & 주변 진흙 방울
        ctx.fillStyle = 'rgba(255,235,205,0.22)';
        ctx.beginPath();
        ctx.ellipse(106, 106, 22, 10, -0.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#5c3a1e';
        [[36, 92, 8], [218, 114, 9], [66, 202, 7], [198, 194, 8], [134, 34, 7]].forEach(([x, y, r]) => {
          ctx.beginPath();
          ctx.arc(x, y, r, 0, Math.PI * 2);
          ctx.fill();
        });
      });
      tex.wrapS = THREE.ClampToEdgeWrapping;
      tex.wrapT = THREE.ClampToEdgeWrapping;
      return tex;
    },

    waterPuddle() {
      const tex = makeCanvas(256, 256, (ctx, w, h) => {
        ctx.clearRect(0, 0, w, h);
        const blobs = [
          [128, 128, 90, 74, -0.15],
          [78, 146, 46, 36, 0.3],
          [176, 104, 48, 34, -0.25],
          [138, 178, 42, 28, 0.1]
        ];
        const grad = ctx.createRadialGradient(118, 118, 12, 128, 128, 100);
        grad.addColorStop(0, 'rgba(56, 189, 248, 0.92)');
        grad.addColorStop(0.65, 'rgba(14, 165, 233, 0.78)');
        grad.addColorStop(1, 'rgba(186, 230, 253, 0.55)');
        ctx.fillStyle = grad;
        blobs.forEach(([x, y, rx, ry, rot]) => {
          ctx.beginPath();
          ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
          ctx.fill();
        });
        // 동심원 물결
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
        ctx.lineWidth = 3;
        [24, 48, 70].forEach((r) => {
          ctx.beginPath();
          ctx.arc(128, 128, r, 0.2, 2.2);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(128, 128, r, 3.5, 5.1);
          ctx.stroke();
        });
        // 반짝임 하이라이트
        ctx.fillStyle = 'rgba(255, 255, 255, 0.62)';
        ctx.beginPath();
        ctx.ellipse(96, 98, 18, 8, -0.5, 0, Math.PI * 2);
        ctx.fill();
      });
      tex.wrapS = THREE.ClampToEdgeWrapping;
      tex.wrapT = THREE.ClampToEdgeWrapping;
      return tex;
    },

    boostChevron() {
      const tex = makeCanvas(128, 128, (ctx, w, h) => {
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = '#2dd4bf';
        ctx.lineWidth = 14;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        // 진행 방향(+Z, 텍스처 하단 방향)을 향하도록 화살표 방향 반전
        [44, 92].forEach((cy) => {
          ctx.beginPath();
          ctx.moveTo(22, cy - 26);
          ctx.lineTo(w / 2, cy + 12);
          ctx.lineTo(w - 22, cy - 26);
          ctx.stroke();
        });
      });
      return tex;
    }
  };

  global.ProceduralTextures = ProceduralTextures;
})(window);
