// Desenha uma zona gerada (zone-gen.ts) num canvas, em pixel art de 16 px por tile, com as cores do bioma (zone-themes.ts).
// A tela mostra a imagem ampliada sem suavizar, então cada tile vira 48 px com os pixels bem marcados.
import type { WildMapId } from '@pokesim-evolution/data/wild-maps';
import { hash2, terrain, type Gate, type Rect, type Zone } from './zone-gen';
import { themes, type Theme } from './zone-themes';
import { zoneOf } from './zones';

export const artTile = 16;

type Pen = CanvasRenderingContext2D;
const px = (pen: Pen, color: string, x: number, y: number, w = 1, h = 1) => { pen.fillStyle = color; pen.fillRect(x, y, w, h); };
const disc = (pen: Pen, color: string, x: number, y: number, r: number) => {
  pen.fillStyle = color;
  pen.beginPath();
  pen.arc(x, y, r, 0, Math.PI * 2);
  pen.fill();
};

function groundTile(pen: Pen, t: Theme, x: number, y: number, tx: number, ty: number, dark = false) {
  px(pen, dark ? t.groundDark : hash2(tx, ty, 1) > 0.5 ? t.ground[0] : t.ground[1], x, y, artTile, artTile);
  for (let i = 0; i < 4; i += 1) {
    const sx = Math.floor(hash2(tx, ty, 10 + i) * 14) + 1;
    const sy = Math.floor(hash2(tx, ty, 20 + i) * 14) + 1;
    const colors = dark ? t.darkSpec : t.spec;
    px(pen, i % 2 ? colors[1] : colors[0], x + sx, y + sy, 1, i % 2 ? 1 : 2);
  }
  if (t.seam && !dark) {
    px(pen, t.seam, x, y + artTile - 1, artTile, 1);
    px(pen, t.seam, x + artTile - 1, y, 1, artTile);
  }
}

function tallTile(pen: Pen, t: Theme, x: number, y: number, tx: number, ty: number) {
  px(pen, t.tall.base, x, y, artTile, artTile);
  for (let i = 0; i < 7; i += 1) {
    const sx = Math.floor(hash2(tx, ty, 30 + i) * 14) + 1;
    const sy = Math.floor(hash2(tx, ty, 40 + i) * 10) + 3;
    px(pen, t.tall.blade, x + sx, y + sy, 1, 4);
    px(pen, t.tall.tip, x + sx, y + sy - 1, 1, 2);
    px(pen, t.tall.shade, x + sx + 1, y + sy + 2, 1, 2);
  }
}

function decorTile(pen: Pen, t: Theme, x: number, y: number, tx: number, ty: number) {
  groundTile(pen, t, x, y, tx, ty);
  const { colors, shape } = t.decor;
  for (let i = 0; i < 2; i += 1) {
    const sx = 3 + Math.floor(hash2(tx, ty, 50 + i) * 9);
    const sy = 3 + Math.floor(hash2(tx, ty, 60 + i) * 9);
    const color = colors[Math.floor(hash2(tx, ty, 70 + i) * colors.length)]!;
    if (shape === 'flower') {
      for (const [dx, dy] of [[0, -1], [0, 1], [-1, 0], [1, 0]] as const) px(pen, color, x + sx + dx, y + sy + dy);
      px(pen, '#ffeb6b', x + sx, y + sy);
    } else if (shape === 'spark') {
      px(pen, color, x + sx, y + sy - 1, 1, 3);
      px(pen, color, x + sx - 1, y + sy, 3, 1);
    } else if (shape === 'shroom') {
      px(pen, '#efe6cf', x + sx, y + sy + 1, 1, 2);
      px(pen, color, x + sx - 1, y + sy, 3, 1);
      px(pen, 'rgba(255,255,255,.8)', x + sx, y + sy, 1, 1);
    } else if (shape === 'crystal') {
      px(pen, color, x + sx, y + sy - 2, 1, 4);
      px(pen, color, x + sx - 1, y + sy, 3, 2);
      px(pen, '#ffffff', x + sx, y + sy - 1, 1, 1);
    } else if (shape === 'light') {
      px(pen, `${color}55`, x + sx - 1, y + sy - 1, 4, 4);
      px(pen, color, x + sx, y + sy, 2, 2);
    } else {
      px(pen, color, x + sx, y + sy, 1, 1);
      px(pen, `${color}66`, x + sx - 1, y + sy, 3, 1);
    }
  }
}

function trailTile(pen: Pen, t: Theme, zone: Zone, x: number, y: number, tx: number, ty: number) {
  const { trail } = t;
  px(pen, hash2(tx, ty, 2) > 0.5 ? trail.a : trail.b, x, y, artTile, artTile);
  for (let i = 0; i < 5; i += 1) {
    const sx = Math.floor(hash2(tx, ty, 80 + i) * 14) + 1;
    const sy = Math.floor(hash2(tx, ty, 90 + i) * 14) + 1;
    px(pen, i % 2 ? trail.dark : trail.light, x + sx, y + sy, i % 2 ? 2 : 1, 1);
  }
  if (trail.mark === 'rails') {
    px(pen, '#3f3a36', x, y + 4, artTile, 1);
    px(pen, '#3f3a36', x, y + 11, artTile, 1);
    px(pen, '#7a5a34', x + 3, y + 3, 2, 10);
    px(pen, '#7a5a34', x + 10, y + 3, 2, 10);
  } else if (trail.mark === 'dash') {
    px(pen, '#f2c230', x + 2, y + 7, 5, 2);
    px(pen, '#f2c230', x + 10, y + 7, 4, 2);
  } else if (trail.mark === 'stones') {
    px(pen, trail.light, x + 2, y + 3, 5, 4);
    px(pen, trail.dark, x + 2, y + 6, 5, 1);
    px(pen, trail.light, x + 9, y + 9, 5, 4);
    px(pen, trail.dark, x + 9, y + 12, 5, 1);
  }
  const open = (dx: number, dy: number) => {
    const n = zone.tiles[(ty + dy) * zone.cols + tx + dx];
    return n === terrain.grass || n === terrain.tall || n === terrain.flowers;
  };
  if (open(0, -1)) px(pen, trail.edge, x, y, artTile, 1);
  if (open(0, 1)) px(pen, trail.edge, x, y + artTile - 1, artTile, 1);
  if (open(-1, 0)) px(pen, trail.edge, x, y, 1, artTile);
  if (open(1, 0)) px(pen, trail.edge, x + artTile - 1, y, 1, artTile);
}

function liquidTile(pen: Pen, t: Theme, zone: Zone, x: number, y: number, tx: number, ty: number) {
  const { liquid } = t;
  px(pen, hash2(tx, ty, 3) > 0.5 ? liquid.a : liquid.b, x, y, artTile, artTile);
  for (let i = 0; i < 2; i += 1) {
    const sx = Math.floor(hash2(tx, ty, 100 + i) * 9);
    const sy = 3 + Math.floor(hash2(tx, ty, 110 + i) * 10);
    px(pen, liquid.hi, x + sx, y + sy, 5, 1);
    px(pen, liquid.lo, x + sx + 1, y + sy + 1, 4, 1);
  }
  const land = (dx: number, dy: number) => {
    const n = zone.tiles[(ty + dy) * zone.cols + tx + dx];
    return n !== undefined && n !== terrain.water && n !== terrain.bridge;
  };
  if (land(0, -1)) { px(pen, liquid.shore, x, y, artTile, 2); px(pen, liquid.foam, x, y + 2, artTile, 1); }
  if (land(0, 1)) px(pen, liquid.shore, x, y + artTile - 2, artTile, 2);
  if (land(-1, 0)) px(pen, liquid.shore, x, y, 2, artTile);
  if (land(1, 0)) px(pen, liquid.shore, x + artTile - 2, y, 2, artTile);
}

function bridgeTile(pen: Pen, t: Theme, x: number, y: number) {
  px(pen, t.liquid.a, x, y, artTile, artTile);
  px(pen, t.plank.base, x, y + 1, artTile, artTile - 2);
  for (let i = 0; i < artTile; i += 4) px(pen, t.plank.post, x + i, y + 1, 1, artTile - 2);
  px(pen, t.plank.hi, x, y + 1, artTile, 1);
}

/** Obstáculo alto (árvore, pinheiro, pilar…), desenhado por cima de tudo para cobrir o que vem atrás. */
function drawObstacle(pen: Pen, t: Theme, x: number, y: number, tx: number, ty: number) {
  const { tree } = t;
  const cx = x + 8 + Math.floor(hash2(tx, ty, 120) * 3) - 1;
  const base = y + 15;
  const tone = hash2(tx, ty, 121) > 0.5;
  switch (t.obstacle) {
    case 'round': {
      px(pen, tree.shadow, cx - 6, base - 2, 13, 3);
      px(pen, tree.trunk, cx - 1, base - 6, 3, 6);
      px(pen, 'rgba(0,0,0,.25)', cx + 1, base - 6, 1, 6);
      disc(pen, tree.outline, cx, y + 8, 9);
      disc(pen, tone ? tree.body : tree.mid, cx, y + 7, 8);
      disc(pen, tree.mid, cx - 2, y + 5, 5);
      disc(pen, tree.hi, cx - 3, y + 4, 2.2);
      break;
    }
    case 'pine': case 'snowpine': {
      px(pen, tree.shadow, cx - 5, base - 1, 11, 3);
      px(pen, tree.trunk, cx - 1, base - 4, 3, 4);
      const snow = t.obstacle === 'snowpine';
      for (let layer = 0; layer < 3; layer += 1) {
        const top = y - 2 + layer * 4;
        const half = 4 + layer * 2;
        pen.fillStyle = tree.outline;
        pen.beginPath(); pen.moveTo(cx, top - 1); pen.lineTo(cx - half - 1, top + 6); pen.lineTo(cx + half + 1, top + 6); pen.closePath(); pen.fill();
        pen.fillStyle = tone ? tree.body : tree.mid;
        pen.beginPath(); pen.moveTo(cx, top); pen.lineTo(cx - half, top + 5); pen.lineTo(cx + half, top + 5); pen.closePath(); pen.fill();
        if (snow) { px(pen, tree.hi, cx - 2, top + 1, 4, 2); px(pen, tree.hi, cx - half + 1, top + 4, half, 1); }
      }
      break;
    }
    case 'dead': {
      px(pen, tree.shadow, cx - 5, base - 1, 11, 3);
      px(pen, tree.trunk, cx - 1, base - 11, 3, 11);
      px(pen, tree.mid, cx - 1, base - 11, 1, 11);
      px(pen, tree.trunk, cx - 5, base - 9, 4, 2);
      px(pen, tree.trunk, cx - 6, base - 12, 2, 4);
      px(pen, tree.trunk, cx + 2, base - 7, 5, 2);
      px(pen, tree.trunk, cx + 6, base - 11, 2, 5);
      px(pen, tree.hi, cx - 1, base - 13, 1, 3);
      px(pen, tree.body, cx - 4, base - 4, 2, 2);
      break;
    }
    case 'palm': {
      px(pen, tree.shadow, cx - 5, base - 1, 11, 3);
      for (let i = 0; i < 11; i += 1) px(pen, i % 2 ? tree.trunk : '#a47a46', cx - 1 + Math.round(Math.sin(i / 4) * 1.5), base - i, 2, 1);
      const topX = cx + 1;
      const topY = base - 11;
      for (const [dx, dy] of [[-7, 1], [-5, -3], [0, -4], [5, -3], [7, 1], [-4, 3], [5, 3]] as const) {
        pen.strokeStyle = tree.outline; pen.lineWidth = 3;
        pen.beginPath(); pen.moveTo(topX, topY); pen.quadraticCurveTo(topX + dx / 2, topY + dy - 3, topX + dx, topY + dy + 2); pen.stroke();
        pen.strokeStyle = tone ? tree.body : tree.mid; pen.lineWidth = 2;
        pen.beginPath(); pen.moveTo(topX, topY); pen.quadraticCurveTo(topX + dx / 2, topY + dy - 3, topX + dx, topY + dy + 2); pen.stroke();
      }
      disc(pen, tree.trunk, topX, topY + 1, 1.5);
      break;
    }
    case 'spire': {
      px(pen, tree.shadow, cx - 6, base - 1, 13, 3);
      pen.fillStyle = tree.outline;
      pen.beginPath(); pen.moveTo(cx, y - 6); pen.lineTo(cx - 8, base); pen.lineTo(cx + 8, base); pen.closePath(); pen.fill();
      pen.fillStyle = tone ? tree.body : tree.mid;
      pen.beginPath(); pen.moveTo(cx, y - 4); pen.lineTo(cx - 6, base - 1); pen.lineTo(cx + 6, base - 1); pen.closePath(); pen.fill();
      px(pen, tree.hi, cx - 1, y + 2, 1, 6);
      px(pen, tree.hi, cx + 2, y + 8, 1, 4);
      break;
    }
    case 'wall': {
      px(pen, tree.outline, x, y, artTile, artTile);
      px(pen, tone ? tree.body : tree.mid, x + 1, y + 2, artTile - 2, artTile - 3);
      px(pen, tree.hi, x + 2, y + 2, 6, 2);
      px(pen, tree.mid, x + 9, y + 8, 5, 3);
      px(pen, tree.outline, x + 4, y + 9, 4, 1);
      break;
    }
    case 'pylon': {
      px(pen, tree.shadow, cx - 5, base - 1, 11, 3);
      px(pen, tree.trunk, cx - 2, base - 15, 4, 15);
      px(pen, tree.body, cx - 1, base - 15, 2, 15);
      px(pen, tree.mid, cx - 5, base - 13, 10, 2);
      px(pen, tree.mid, cx - 4, base - 9, 8, 2);
      px(pen, tree.hi, cx - 1, base - 18, 3, 3);
      px(pen, 'rgba(95,211,255,.35)', cx - 3, base - 20, 7, 7);
      break;
    }
    default: {
      // Cogumelo gigante brilhante.
      px(pen, tree.shadow, cx - 6, base - 1, 13, 3);
      px(pen, tree.trunk, cx - 2, base - 7, 5, 7);
      px(pen, 'rgba(0,0,0,.12)', cx + 1, base - 7, 2, 7);
      disc(pen, 'rgba(255,214,255,.28)', cx, y + 4, 10);
      disc(pen, tree.outline, cx, y + 6, 9);
      disc(pen, tone ? tree.body : tree.mid, cx, y + 5, 8);
      disc(pen, tree.hi, cx - 3, y + 3, 1.8);
      disc(pen, tree.hi, cx + 3, y + 5, 1.4);
      px(pen, tree.outline, cx - 9, y + 6, 18, 1);
    }
  }
}

function rockTile(pen: Pen, t: Theme, x: number, y: number) {
  const { rock } = t;
  px(pen, rock.shadow, x + 2, y + 12, 12, 2);
  px(pen, rock.a, x + 2, y + 6, 12, 7);
  px(pen, rock.b, x + 3, y + 5, 10, 7);
  px(pen, rock.c, x + 4, y + 5, 5, 2);
  px(pen, rock.d, x + 9, y + 10, 4, 2);
}

function fenceTile(pen: Pen, t: Theme, zone: Zone, x: number, y: number, tx: number, ty: number) {
  groundTile(pen, t, x, y, tx, ty);
  const at = (dx: number, dy: number) => zone.tiles[(ty + dy) * zone.cols + tx + dx] === terrain.fence;
  if (zone.fence === 'graves') {
    px(pen, 'rgba(0,0,0,.2)', x + 3, y + 13, 10, 2);
    px(pen, '#8b8d84', x + 4, y + 4, 8, 10);
    px(pen, '#b4b6ac', x + 5, y + 3, 6, 2);
    px(pen, '#b4b6ac', x + 5, y + 5, 2, 8);
    px(pen, '#5b5d56', x + 8, y + 6, 1, 4);
    px(pen, '#5b5d56', x + 7, y + 7, 3, 1);
    return;
  }
  const sideways = at(-1, 0) || at(1, 0);
  const vertical = at(0, -1) || at(0, 1);
  px(pen, 'rgba(0,0,0,.18)', x, y + 14, artTile, 2);
  const { fence } = t;
  if (zone.fence === 'barrier') {
    px(pen, fence.post, x, y + 5, artTile, 7);
    for (let i = 0; i < artTile; i += 4) { px(pen, fence.rail, x + i, y + 5, 2, 7); px(pen, fence.postHi, x + i + 2, y + 5, 2, 7); }
    px(pen, fence.postHi, x, y + 4, artTile, 1);
    return;
  }
  if (sideways || !vertical) {
    px(pen, fence.rail, x, y + 6, artTile, 2);
    px(pen, fence.rail, x, y + 10, artTile, 2);
    px(pen, fence.railHi, x, y + 6, artTile, 1);
  }
  if (vertical) px(pen, fence.rail, x + 6, y, 3, artTile);
  px(pen, fence.post, x + 6, y + 3, 3, 11);
  px(pen, fence.postHi, x + 6, y + 3, 1, 11);
}

function drawBuilding(pen: Pen, t: Theme, rect: Rect) {
  const b = t.building;
  const left = rect.x * artTile;
  const top = rect.y * artTile;
  const width = rect.w * artTile;
  const height = rect.h * artTile;
  const mid = left + Math.floor(width / 2);
  px(pen, 'rgba(0,0,0,.25)', left + 4, top + height - 4, width, 6);
  px(pen, b.wall, left, top + 22, width, height - 22);
  for (let x = left + 6; x < left + width; x += 8) px(pen, b.wallDark, x, top + 22, 1, height - 22);
  if (b.shape === 'flat') {
    px(pen, b.roof, left - 4, top + 12, width + 8, 14);
    px(pen, b.roofHi, left - 4, top + 12, width + 8, 3);
    px(pen, b.trim, left - 4, top + 26, width + 8, 2);
  } else if (b.shape === 'pagoda') {
    for (let tier = 0; tier < 2; tier += 1) {
      const inset = tier * 12;
      px(pen, b.roof, left - 8 + inset, top + 8 + tier * 12, width + 16 - inset * 2, 8);
      px(pen, b.roofHi, left - 8 + inset, top + 8 + tier * 12, width + 16 - inset * 2, 2);
      px(pen, b.wallDark, left - 8 + inset, top + 16 + tier * 12, width + 16 - inset * 2, 2);
    }
    px(pen, b.trim, left, top + 26, width, 2);
  } else {
    pen.fillStyle = b.roof;
    pen.beginPath();
    pen.moveTo(left - 6, top + 26); pen.lineTo(mid, top - 4); pen.lineTo(left + width + 6, top + 26);
    pen.closePath(); pen.fill();
    pen.fillStyle = b.roofHi;
    pen.beginPath();
    pen.moveTo(left + 2, top + 24); pen.lineTo(mid, top); pen.lineTo(left + width - 2, top + 24);
    pen.closePath(); pen.fill();
    px(pen, b.trim, left, top + 24, width, 2);
    if (b.shape === 'ruin') {
      // Telhado quebrado: um pedaço do telhado some e a parede tem falhas.
      px(pen, 'rgba(0,0,0,.45)', mid - 6, top + 8, 12, 10);
      px(pen, t.groundDark, left + 2, top + 22, 8, 4);
      px(pen, t.groundDark, left + width - 12, top + 24, 8, 4);
    } else {
      px(pen, b.trim, mid - 5, top + 10, 10, 10);
      px(pen, b.wallDark, mid - 3, top + 12, 6, 6);
    }
  }
  const doorX = mid - 12;
  const doorY = top + height - 28;
  if (b.entrance === 'hole') {
    px(pen, b.trim, doorX - 4, doorY - 4, 32, 32);
    px(pen, b.door, doorX, doorY, 24, 28);
    px(pen, b.wallDark, doorX + 2, doorY + 22, 20, 2);
  } else if (b.entrance === 'arch') {
    px(pen, b.trim, doorX - 2, doorY - 2, 28, 30);
    px(pen, b.door, doorX, doorY + 6, 24, 22);
    pen.fillStyle = b.door;
    pen.beginPath(); pen.arc(doorX + 12, doorY + 8, 12, Math.PI, 0); pen.fill();
    px(pen, b.doorDark, doorX + 4, doorY + 10, 16, 1);
  } else {
    px(pen, b.doorDark, doorX - 2, doorY - 2, 28, 30);
    px(pen, b.door, doorX, doorY, 24, 28);
    pen.strokeStyle = b.doorDark;
    pen.lineWidth = 2;
    pen.beginPath();
    pen.moveTo(doorX + 1, doorY + 1); pen.lineTo(doorX + 23, doorY + 27);
    pen.moveTo(doorX + 23, doorY + 1); pen.lineTo(doorX + 1, doorY + 27);
    pen.stroke();
  }
}

function drawGate(pen: Pen, t: Theme, gate: Gate) {
  const left = gate.x * artTile;
  const top = gate.y * artTile;
  const width = gate.w * artTile;
  const height = gate.h * artTile;
  px(pen, t.trail.light, left, top, width, height);
  pen.fillStyle = t.trail.dark;
  const vertical = gate.side === 'n' || gate.side === 's';
  const outward = gate.side === 'n' ? [0, -1] : gate.side === 's' ? [0, 1] : gate.side === 'w' ? [-1, 0] : [1, 0];
  const count = vertical ? gate.w : gate.h;
  for (let i = 0; i < count; i += 1) {
    const cx = left + (vertical ? i * artTile + 8 : width / 2);
    const cy = top + (vertical ? height / 2 : i * artTile + 8);
    pen.beginPath();
    pen.moveTo(cx + outward[0]! * 5, cy + outward[1]! * 5);
    pen.lineTo(cx - outward[1]! * 4 - outward[0]! * 3, cy + outward[0]! * 4 - outward[1]! * 3);
    pen.lineTo(cx + outward[1]! * 4 - outward[0]! * 3, cy - outward[0]! * 4 - outward[1]! * 3);
    pen.closePath();
    pen.fill();
  }
  const pillar = (x: number, y: number) => {
    px(pen, 'rgba(0,0,0,.3)', x + 2, y + 18, 14, 4);
    px(pen, '#7d7d89', x + 1, y - 10, 14, 30);
    px(pen, '#a4a4b1', x + 3, y - 10, 5, 30);
    px(pen, '#656571', x + 11, y - 10, 4, 30);
    px(pen, '#bdbdc9', x - 1, y - 14, 18, 6);
    px(pen, '#6b6b77', x - 1, y - 9, 18, 2);
  };
  if (vertical) {
    pillar(left - artTile, top + (gate.side === 'n' ? 8 : 6));
    pillar(left + width, top + (gate.side === 'n' ? 8 : 6));
  } else {
    pillar(left + 2, top - artTile + 6);
    pillar(left + 2, top + height + 2);
  }
}

/** Desenha a zona inteira num canvas novo. */
export function renderZone(zone: Zone, t: Theme): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = zone.cols * artTile;
  canvas.height = zone.rows * artTile;
  const pen = canvas.getContext('2d')!;
  pen.imageSmoothingEnabled = false;

  for (let ty = 0; ty < zone.rows; ty += 1) {
    for (let tx = 0; tx < zone.cols; tx += 1) {
      const tile = zone.tiles[ty * zone.cols + tx]!;
      const x = tx * artTile;
      const y = ty * artTile;
      switch (tile) {
        case terrain.tall: tallTile(pen, t, x, y, tx, ty); break;
        case terrain.flowers: decorTile(pen, t, x, y, tx, ty); break;
        case terrain.trail: case terrain.gate: trailTile(pen, t, zone, x, y, tx, ty); break;
        case terrain.water: liquidTile(pen, t, zone, x, y, tx, ty); break;
        case terrain.bridge: bridgeTile(pen, t, x, y); break;
        case terrain.tree: groundTile(pen, t, x, y, tx, ty, true); break;
        case terrain.fence: fenceTile(pen, t, zone, x, y, tx, ty); break;
        default: groundTile(pen, t, x, y, tx, ty);
      }
    }
  }
  for (let ty = 0; ty < zone.rows; ty += 1) {
    for (let tx = 0; tx < zone.cols; tx += 1) {
      if (zone.tiles[ty * zone.cols + tx] === terrain.rock) rockTile(pen, t, tx * artTile, ty * artTile);
    }
  }
  if (zone.barn) drawBuilding(pen, t, zone.barn);
  for (const gate of zone.gates) drawGate(pen, t, gate);
  // Obstáculos altos por cima de tudo, de cima para baixo, para que os de baixo cubram os de cima.
  for (let ty = 0; ty < zone.rows; ty += 1) {
    for (let tx = 0; tx < zone.cols; tx += 1) {
      if (zone.tiles[ty * zone.cols + tx] === terrain.tree) drawObstacle(pen, t, tx * artTile, ty * artTile, tx, ty);
    }
  }
  return canvas;
}

const urls = new Map<WildMapId, string>();

/** Imagem (data URL) da zona refeita, desenhada uma vez e guardada. */
export function zoneArtUrl(map: WildMapId): string | null {
  const cached = urls.get(map);
  if (cached) return cached;
  const zone = zoneOf(map);
  const theme = themes[map];
  if (!zone || !theme || typeof document === 'undefined') return null;
  const url = renderZone(zone, theme).toDataURL('image/png');
  urls.set(map, url);
  return url;
}

const thumbs = new Map<WildMapId, string>();

/** Miniatura da zona (para a escolha de bioma): bem menor, então barata de codificar. */
export function zoneThumbUrl(map: WildMapId): string | null {
  const cached = thumbs.get(map);
  if (cached) return cached;
  const zone = zoneOf(map);
  const theme = themes[map];
  if (!zone || !theme || typeof document === 'undefined') return null;
  const full = renderZone(zone, theme);
  const small = document.createElement('canvas');
  small.width = zone.cols * 4;
  small.height = zone.rows * 4;
  const pen = small.getContext('2d')!;
  pen.imageSmoothingEnabled = true;
  pen.drawImage(full, 0, 0, small.width, small.height);
  const url = small.toDataURL('image/png');
  thumbs.set(map, url);
  return url;
}
