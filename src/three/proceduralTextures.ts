import * as THREE from 'three';

function createCanvas(size: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

export interface ProceduralTextureBank {
  astrolabeDial: THREE.CanvasTexture;
  compassPlinth: THREE.CanvasTexture;
  brushedMetalRoughness: THREE.CanvasTexture;
  stoneTerrain: THREE.CanvasTexture;
  sandRipple: THREE.CanvasTexture;
  cobbleGrid: THREE.CanvasTexture;
  lunarTechGrid: THREE.CanvasTexture;
  hieroglyphTablet: THREE.CanvasTexture;
  vitruvianFolio: THREE.CanvasTexture;
  goldenRecord: THREE.CanvasTexture;
  particleSoft: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  dispose: () => void;
}

export function createProceduralTextureBank(
  maxAnisotropy: number
): ProceduralTextureBank {
  const textures: THREE.Texture[] = [];

  const registerColor = (canvas: HTMLCanvasElement, repeat = 1): THREE.CanvasTexture => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = maxAnisotropy;
    if (repeat > 1) {
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(repeat, repeat);
    }
    textures.push(tex);
    return tex;
  };

  const registerData = (canvas: HTMLCanvasElement, repeat = 1): THREE.CanvasTexture => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.NoColorSpace;
    tex.anisotropy = maxAnisotropy;
    if (repeat > 1) {
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(repeat, repeat);
    }
    textures.push(tex);
    return tex;
  };

  // 1. Engraved Brass Astrolabe Dial Ring Texture
  const astrolabeDial = (() => {
    const [canvas, ctx] = createCanvas(1024);
    ctx.fillStyle = '#c89b4b';
    ctx.fillRect(0, 0, 1024, 1024);

    // Subtle brushed streaks
    for (let i = 0; i < 600; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,240,190,0.06)' : 'rgba(60,40,10,0.06)';
      ctx.fillRect(0, Math.random() * 1024, 1024, 1 + Math.random() * 2);
    }

    // Degree markings along horizontal wrap
    ctx.strokeStyle = '#332208';
    ctx.fillStyle = '#291a06';
    ctx.font = '600 22px Georgia, serif';
    ctx.textAlign = 'center';
    const numerals = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
    for (let i = 0; i < 144; i++) {
      const x = (i / 144) * 1024;
      const major = i % 12 === 0;
      const med = i % 4 === 0;
      ctx.lineWidth = major ? 4 : med ? 2 : 1;
      ctx.beginPath();
      ctx.moveTo(x, 120);
      ctx.lineTo(x, major ? 260 : med ? 210 : 170);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(x, 904);
      ctx.lineTo(x, major ? 764 : med ? 814 : 854);
      ctx.stroke();

      if (major) {
        const idx = (i / 12) % 12;
        ctx.fillText(numerals[idx], x, 520);
      }
    }
    return registerColor(canvas);
  })();

  // 2. Compass Plinth Inlay
  const compassPlinth = (() => {
    const [canvas, ctx] = createCanvas(1024);
    const cx = 512;
    const cy = 512;
    ctx.fillStyle = '#1b1d22';
    ctx.fillRect(0, 0, 1024, 1024);

    // Radial stone grain
    for (let i = 0; i < 2000; i++) {
      const r = Math.random() * 510;
      const a = Math.random() * Math.PI * 2;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.025)' : 'rgba(0,0,0,0.06)';
      ctx.fillRect(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 3, 3);
    }

    // Concentric brass rings
    const radii = [470, 445, 360, 250, 140];
    radii.forEach((r, idx) => {
      ctx.strokeStyle = idx % 2 === 0 ? '#d2a24c' : '#856732';
      ctx.lineWidth = idx === 0 ? 8 : 3;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    });

    // 360 ticks
    for (let i = 0; i < 72; i++) {
      const angle = (i / 72) * Math.PI * 2;
      const inner = i % 6 === 0 ? 368 : 412;
      ctx.strokeStyle = '#d7ab5a';
      ctx.lineWidth = i % 6 === 0 ? 3 : 1.2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(angle) * inner, cy + Math.sin(angle) * inner);
      ctx.lineTo(cx + Math.cos(angle) * 442, cy + Math.sin(angle) * 442);
      ctx.stroke();
    }

    // 8-point astrolabe star
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.strokeStyle = i % 2 === 0 ? '#d8ad5d' : '#7a5d2e';
      ctx.lineWidth = i % 2 === 0 ? 4 : 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(a) * 355, cy + Math.sin(a) * 355);
      ctx.stroke();
    }

    return registerColor(canvas);
  })();

  // 3. Brushed Metal Roughness Map
  const brushedMetalRoughness = (() => {
    const [canvas, ctx] = createCanvas(512);
    ctx.fillStyle = '#484848';
    ctx.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y++) {
      const v = 50 + Math.floor(Math.random() * 55);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(0, y, 512, 1);
    }
    return registerData(canvas, 2);
  })();

  // 4. Organic Stone / Earth Terrain Texture
  const stoneTerrain = (() => {
    const [canvas, ctx] = createCanvas(512);
    ctx.fillStyle = '#b9b4aa';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 4500; i++) {
      const x = Math.random() * 512;
      const y = Math.random() * 512;
      const r = 1 + Math.random() * 5;
      const shade = 145 + Math.floor(Math.random() * 65);
      ctx.fillStyle = `rgba(${shade},${shade - 4},${shade - 10},0.28)`;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    return registerColor(canvas, 8);
  })();

  // 5. Wind-Carved Desert Sand Ripple
  const sandRipple = (() => {
    const [canvas, ctx] = createCanvas(512);
    ctx.fillStyle = '#d9b478';
    ctx.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y += 16) {
      const grad = ctx.createLinearGradient(0, y, 0, y + 16);
      grad.addColorStop(0, 'rgba(255, 232, 185, 0.28)');
      grad.addColorStop(0.5, 'rgba(180, 130, 72, 0.24)');
      grad.addColorStop(1, 'rgba(255, 232, 185, 0.28)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, y, 512, 16);
    }
    return registerColor(canvas, 10);
  })();

  // 6. Industrial Cobble / Iron Plate Grid
  const cobbleGrid = (() => {
    const [canvas, ctx] = createCanvas(512);
    ctx.fillStyle = '#33343a';
    ctx.fillRect(0, 0, 512, 512);
    const cell = 64;
    for (let y = 0; y < 512; y += cell) {
      for (let x = 0; x < 512; x += cell) {
        const offset = (y / cell) % 2 === 0 ? 0 : cell / 2;
        const v = 56 + Math.floor(Math.random() * 24);
        ctx.fillStyle = `rgb(${v},${v},${v + 4})`;
        ctx.fillRect((x + offset) % 512 + 2, y + 2, cell - 4, cell - 4);
      }
    }
    return registerColor(canvas, 10);
  })();

  // 7. Lunar Regolith & Precision Hex Grid
  const lunarTechGrid = (() => {
    const [canvas, ctx] = createCanvas(512);
    ctx.fillStyle = '#252a35';
    ctx.fillRect(0, 0, 512, 512);
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.16)';
    ctx.lineWidth = 2;
    for (let i = 0; i <= 512; i += 64) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 512);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(512, i);
      ctx.stroke();
    }
    for (let i = 0; i < 800; i++) {
      ctx.fillStyle = 'rgba(255,255,255,0.05)';
      ctx.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
    }
    return registerColor(canvas, 8);
  })();

  // 8. Hieroglyphic Royal Stele Texture
  const hieroglyphTablet = (() => {
    const [canvas, ctx] = createCanvas(512);
    ctx.fillStyle = '#2c2927';
    ctx.fillRect(0, 0, 512, 512);
    ctx.strokeStyle = '#c89e52';
    ctx.lineWidth = 3;
    ctx.strokeRect(26, 26, 460, 460);

    // Horizontal registers with geometric glyph symbols
    for (let row = 0; row < 7; row++) {
      const y = 62 + row * 60;
      ctx.strokeStyle = 'rgba(200, 158, 82, 0.45)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(42, y + 40);
      ctx.lineTo(470, y + 40);
      ctx.stroke();

      for (let col = 0; col < 8; col++) {
        const x = 66 + col * 52;
        ctx.strokeStyle = '#d9b56c';
        ctx.lineWidth = 2.5;
        const type = (row * 7 + col) % 4;
        ctx.beginPath();
        if (type === 0) {
          // Ankh-like glyph
          ctx.arc(x, y + 10, 7, 0, Math.PI * 2);
          ctx.moveTo(x, y + 17);
          ctx.lineTo(x, y + 32);
          ctx.moveTo(x - 8, y + 22);
          ctx.lineTo(x + 8, y + 22);
        } else if (type === 1) {
          // Eye / solar disc
          ctx.ellipse(x, y + 18, 12, 6, 0, 0, Math.PI * 2);
          ctx.arc(x, y + 18, 3, 0, Math.PI * 2);
        } else if (type === 2) {
          // Reed / feather stroke
          ctx.moveTo(x - 6, y + 30);
          ctx.lineTo(x - 6, y + 6);
          ctx.lineTo(x + 6, y + 14);
          ctx.lineTo(x - 6, y + 20);
        } else {
          // Water ripple / chevron
          ctx.moveTo(x - 12, y + 18);
          ctx.lineTo(x - 4, y + 11);
          ctx.lineTo(x + 4, y + 24);
          ctx.lineTo(x + 12, y + 14);
        }
        ctx.stroke();
      }
    }
    return registerColor(canvas);
  })();

  // 9. Renaissance Illuminated Vitruvian Codex Folio
  const vitruvianFolio = (() => {
    const [canvas, ctx] = createCanvas(512);
    ctx.fillStyle = '#ead9b7';
    ctx.fillRect(0, 0, 512, 512);

    ctx.strokeStyle = '#5c3c24';
    ctx.lineWidth = 3;
    ctx.strokeRect(28, 28, 456, 456);

    // Geometric circle + square proportion diagram
    ctx.beginPath();
    ctx.arc(256, 256, 130, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeRect(148, 148, 216, 216);

    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(126, 256);
    ctx.lineTo(386, 256);
    ctx.moveTo(256, 126);
    ctx.lineTo(256, 386);
    ctx.stroke();

    // Script lines top and bottom
    ctx.fillStyle = '#5c3c24';
    for (let i = 0; i < 4; i++) {
      ctx.fillRect(58, 56 + i * 14, 396 - (i % 2) * 40, 3);
      ctx.fillRect(58, 412 + i * 14, 396 - (i % 2) * 55, 3);
    }

    return registerColor(canvas);
  })();

  // 10. Golden Archive Record Disc
  const goldenRecord = (() => {
    const [canvas, ctx] = createCanvas(512);
    const cx = 256;
    const cy = 256;
    const grad = ctx.createRadialGradient(cx, cy, 20, cx, cy, 250);
    grad.addColorStop(0, '#fff1b8');
    grad.addColorStop(0.5, '#d9a441');
    grad.addColorStop(1, '#9c6f1d');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);

    ctx.strokeStyle = '#5c3f0c';
    ctx.lineWidth = 2;
    for (let r = 35; r < 245; r += 8) {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    // Pulsar map radial lines
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      ctx.strokeStyle = '#fff5cc';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx - 80, cy + 40);
      ctx.lineTo(cx - 80 + Math.cos(a) * 68, cy + 40 + Math.sin(a) * 68);
      ctx.stroke();
    }
    return registerColor(canvas);
  })();

  // 11. Soft Particle Glow Sprite
  const particleSoft = (() => {
    const [canvas, ctx] = createCanvas(128);
    const grad = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.35, 'rgba(255,255,255,0.65)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
    return registerColor(canvas);
  })();

  // 12. Radial Contact Shadow
  const contactShadow = (() => {
    const [canvas, ctx] = createCanvas(256);
    const grad = ctx.createRadialGradient(128, 128, 8, 128, 128, 124);
    grad.addColorStop(0, 'rgba(0,0,0,0.65)');
    grad.addColorStop(0.55, 'rgba(0,0,0,0.28)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
    return registerColor(canvas);
  })();

  return {
    astrolabeDial,
    compassPlinth,
    brushedMetalRoughness,
    stoneTerrain,
    sandRipple,
    cobbleGrid,
    lunarTechGrid,
    hieroglyphTablet,
    vitruvianFolio,
    goldenRecord,
    particleSoft,
    contactShadow,
    dispose: () => {
      textures.forEach((t) => t.dispose());
    },
  };
}
