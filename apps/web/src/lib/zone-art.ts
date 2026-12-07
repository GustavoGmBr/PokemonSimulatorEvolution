// Desenha uma zona gerada (zone-gen.ts) num canvas, em pixel art de 16 px por tile, com as cores do bioma (zone-themes.ts).
// A tela mostra a imagem ampliada sem suavizar, então cada tile vira 48 px com os pixels bem marcados.
import type { WildMapId } from '@pokesim-evolution/data/wild-maps';
import { hash2, noise, terrain, type Gate, type Rect, type Zone } from './zone-gen';
import { detailLandmark } from './zone-landmarks';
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
const sides = [[0, -1], [1, 0], [0, 1], [-1, 0]] as const;
const diagonals = [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const;
const around = [...sides, ...diagonals];
function tileAt(zone: Zone, x: number, y: number) {
  return x >= 0 && x < zone.cols && y >= 0 && y < zone.rows ? zone.tiles[y * zone.cols + x] : undefined;
}

function groundTile(pen: Pen, t: Theme, x: number, y: number, tx: number, ty: number, dark = false) {
  const patch = noise(tx * .13, ty * .13, 126);
  const lit = patch + (hash2(tx, ty, 1) - .5) * .16 > .49;
  px(pen, dark ? t.groundDark : t.ground[lit ? 0 : 1], x, y, artTile, artTile);
  for (let i = 0; i < 3; i += 1) {
    const sx = Math.floor(hash2(tx, ty, 10 + i) * 14) + 1;
    const sy = Math.floor(hash2(tx, ty, 20 + i) * 14) + 1;
    const colors = dark ? t.darkSpec : t.spec;
    px(pen, colors[i % 2]!, x + sx, y + sy, i % 2 ? 2 : 1, 1);
  }
  if (dark) return;
  if (t.seam) {
    if (ty % 2 === 1) px(pen, t.seam, x, y + 15, 16);
    if ((tx + Math.floor(ty / 2)) % 2 === 1) px(pen, t.seam, x + 15, y, 1, 16);
  }
  if (hash2(tx, ty, 207) > .27) return;
  const sx = x + 4 + Math.floor(hash2(tx, ty, 208) * 7);
  const sy = y + 5 + Math.floor(hash2(tx, ty, 209) * 7);
  const [shade, light] = t.spec;
  switch (t.biome) {
    case 'campina': case 'floresta': case 'santuario':
      px(pen, shade, sx - 2, sy + 1, 6);
      px(pen, shade, sx - 1, sy - 2, 1, 3);
      px(pen, light, sx + 1, sy - 2, 1, 2);
      px(pen, light, sx + 2, sy - 3);
      break;
    case 'litoral': case 'pico':
      px(pen, light, sx - 3, sy, 6);
      px(pen, light, sx + 3, sy - 1, 3);
      px(pen, shade, sx - 2, sy + 1, 6);
      break;
    case 'vulcao': case 'caverna':
      px(pen, shade, sx - 3, sy, 5);
      px(pen, shade, sx + 1, sy + 1, 4);
      px(pen, light, sx + 1, sy + 2, 2);
      if (t.biome === 'vulcao' && patch > .58) px(pen, '#be704e', sx - 2, sy, 2);
      break;
    case 'pantano':
      px(pen, shade, sx - 3, sy, 7, 2);
      px(pen, shade, sx - 1, sy - 1, 4, 4);
      px(pen, light, sx - 2, sy, 3);
      break;
    case 'tecnologico':
      px(pen, shade, sx - 3, sy - 2, 8, 5);
      px(pen, light, sx - 2, sy - 1, 1, 2);
      px(pen, light, sx + 1, sy - 1, 1, 2);
      px(pen, light, sx + 4, sy - 1, 1, 2);
      break;
  }
}

function tallTile(pen: Pen, t: Theme, zone: Zone, x: number, y: number, tx: number, ty: number) {
  groundTile(pen, t, x, y, tx, ty);
  const [n, e, s, w] = sides.map(([dx, dy]) => tileAt(zone, tx + dx, ty + dy) === terrain.tall ? 0 : 3) as [number, number, number, number];
  px(pen, t.tall.base, x + w, y + n, 16 - w - e, 16 - n - s);
  for (let i = 0; i < 5; i += 1) {
    const sx = Math.floor(hash2(tx, ty, 30 + i) * 12) + 2;
    const sy = Math.floor(hash2(tx, ty, 40 + i) * 9) + 4;
    if (t.biome === 'pico' || t.biome === 'tecnologico') {
      px(pen, t.tall.shade, x + sx - 2, y + sy, 5, 2);
      px(pen, t.tall.tip, x + sx - 2, y + sy, 3);
      continue;
    }
    px(pen, t.tall.shade, x + sx - 2, y + sy + 2, 5);
    px(pen, t.tall.blade, x + sx, y + sy - 1, 2, 4);
    px(pen, t.tall.tip, x + sx - 1, y + sy - 2, 1, 2);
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

function routeTile(tile: number | undefined) {
  return tile === terrain.trail || tile === terrain.gate || tile === terrain.bridge;
}

/** Direção predominante do corredor, calculada da própria grade, inclusive nas pontes. */
function routeAxis(zone: Zone, tx: number, ty: number) {
  const spans = sides.map(([dx, dy]) => {
    let length = 0;
    while (length < 6 && routeTile(tileAt(zone, tx + dx * (length + 1), ty + dy * (length + 1)))) length++;
    return length;
  });
  const [n, e, s, w] = spans as [number, number, number, number];
  return e + w >= n + s ? { horizontal: true, before: n, after: s } : { horizontal: false, before: w, after: e };
}

function trailTile(pen: Pen, t: Theme, zone: Zone, x: number, y: number, tx: number, ty: number) {
  const { trail } = t;
  px(pen, noise(tx * .26, ty * .26, 2) > 0.47 ? trail.a : trail.b, x, y, artTile, artTile);
  for (let i = 0; i < 4; i += 1) {
    const sx = Math.floor(hash2(tx, ty, 80 + i) * 14) + 1;
    const sy = Math.floor(hash2(tx, ty, 90 + i) * 14) + 1;
    px(pen, i % 2 ? trail.dark : trail.light, x + sx, y + sy, i % 2 ? 2 : 1, 1);
  }
  if (trail.mark === 'rails' || trail.mark === 'dash') {
    const { horizontal, before, after } = routeAxis(zone, tx, ty);
    const paint = (color: string, u: number, v: number, w: number, h: number) => {
      if (horizontal) px(pen, color, x + u, y + v, w, h);
      else px(pen, color, x + v, y + u, h, w);
    };
    // O corredor tem largura variável, mas só a faixa central recebe sinalização.
    if (before === after && before < 3) {
      if (trail.mark === 'rails') {
        for (const u of [2, 10]) paint('#654939', u, 2, 3, 12);
        for (const v of [4, 11]) {
          paint('#393645', 0, v, 16, 2);
          paint('#aca4a3', 0, v, 16, 1);
        }
      } else {
        paint(trail.dark, 0, 5, 16, 6);
        paint('#e3c266', 4, 7, 8, 2);
      }
    }
  } else if (trail.mark === 'stones') {
    px(pen, trail.light, x + 2, y + 3, 5, 4);
    px(pen, trail.dark, x + 2, y + 6, 5, 1);
    px(pen, trail.light, x + 9, y + 9, 5, 4);
    px(pen, trail.dark, x + 9, y + 12, 5, 1);
  }
  for (const [dx, dy] of sides) {
    if (routeTile(tileAt(zone, tx + dx, ty + dy))) continue;
    const ex = x + (dx > 0 ? 14 : 0);
    const ey = y + (dy > 0 ? 14 : 0);
    px(pen, trail.edge, ex, ey, dx ? 2 : 16, dy ? 2 : 16);
    const offset = 3 + Math.floor(hash2(tx, ty, 142 + dx + dy * 3) * 8);
    px(pen, trail.dark, ex + (dx ? dx > 0 ? -1 : 2 : offset), ey + (dy ? dy > 0 ? -1 : 2 : offset), dx ? 1 : 4, dy ? 1 : 4);
  }
}

function liquidTile(pen: Pen, t: Theme, zone: Zone, x: number, y: number, tx: number, ty: number) {
  const { liquid } = t;
  const land = (dx: number, dy: number) => {
    const n = tileAt(zone, tx + dx, ty + dy);
    return n !== undefined && n !== terrain.water && n !== terrain.bridge;
  };
  const coast = t.biome === 'litoral' || t.biome === 'santuario';
  const shallow = coast && around.some(([dx, dy]) => land(dx, dy) || land(dx * 2, dy * 2) || land(dx * 3, dy * 3));
  const current = noise(tx * .2, ty * .25, 3);
  const base = shallow ? liquid.a : current > .68 ? liquid.a : current < .27 ? liquid.lo : liquid.b;
  px(pen, base, x, y, artTile, artTile);
  const wave = hash2(tx, ty, 100);
  const sx = x + 2 + Math.floor(wave * 6);
  const sy = y + 4 + Math.floor(hash2(tx, ty, 110) * 7);
  if (wave < .57) {
    switch (t.biome) {
      case 'pico': case 'vulcao': case 'tecnologico':
        px(pen, liquid.lo, sx, sy, 6, 2);
        px(pen, liquid.hi, sx - 1, sy + 1, 4);
        px(pen, liquid.hi, sx + 3, sy + 2, 1, 2);
        px(pen, liquid.hi, sx + 4, sy + 4, 4);
        break;
      case 'pantano':
        px(pen, liquid.lo, sx, sy + 1, 7, 2);
        px(pen, '#7b925d', sx, sy, 5, 2);
        px(pen, '#a2a871', sx + 1, sy, 2);
        if (wave < .12) px(pen, '#c49bb2', sx + 3, sy - 1, 2);
        break;
      default:
        px(pen, liquid.hi, sx, sy, coast ? 8 : 5);
        px(pen, liquid.hi, sx - 2, sy + 1, 2);
        px(pen, coast && shallow ? liquid.foam : liquid.lo, sx + 2, sy + 3, 4);
    }
  }
  for (const [dx, dy] of sides) {
    if (!land(dx, dy)) continue;
    const edge = coast ? 3 : 2;
    px(pen, liquid.shore, x + (dx > 0 ? 16 - edge : 0), y + (dy > 0 ? 16 - edge : 0), dx ? edge : 16, dy ? edge : 16);
    if (coast) {
      const surf = x + (dx > 0 ? 10 : dx < 0 ? 3 : 0);
      const surfY = y + (dy > 0 ? 10 : dy < 0 ? 3 : 0);
      px(pen, `${liquid.shore}70`, surf, surfY, dx ? 3 : 16, dy ? 3 : 16);
    }
    const run = 7 + Math.floor(hash2(tx, ty, 214 + dx + dy * 3) * 6);
    px(pen, liquid.foam, x + (dx > 0 ? 15 - edge : dx < 0 ? edge : 2), y + (dy > 0 ? 15 - edge : dy < 0 ? edge : 2), dx ? 1 : run, dy ? 1 : run);
  }
  for (const [dx, dy] of diagonals) {
    if (land(dx, dy) && !land(dx, 0) && !land(0, dy)) {
      px(pen, liquid.shore, x + (dx > 0 ? 14 : 0), y + (dy > 0 ? 14 : 0), 2, 2);
    }
  }
}

function bridgeTile(pen: Pen, t: Theme, zone: Zone, x: number, y: number, tx: number, ty: number) {
  const { horizontal } = routeAxis(zone, tx, ty);
  const paint = (color: string, u: number, v: number, w: number, h: number) => {
    if (horizontal) px(pen, color, x + u, y + v, w, h);
    else px(pen, color, x + v, y + u, h, w);
  };
  const [dx, dy] = horizontal ? [0, 1] : [1, 0];
  const nearEdge = tileAt(zone, tx - dx, ty - dy) === terrain.water;
  const farEdge = tileAt(zone, tx + dx, ty + dy) === terrain.water;
  paint(t.plank.base, 0, 0, 16, 16);
  for (const u of [0, 4, 8, 12]) paint(t.plank.post, u, 0, 1, 16);
  if (nearEdge) paint(t.plank.hi, 0, 0, 16, 2);
  if (farEdge) paint(t.plank.post, 0, 14, 16, 2);
}

/** Obstáculo alto (árvore, pinheiro, pilar…), desenhado por cima de tudo para cobrir o que vem atrás. */
function drawObstacle(pen: Pen, t: Theme, x: number, y: number, tx: number, ty: number) {
  const { tree } = t;
  const cx = x + 8 + Math.floor(hash2(tx, ty, 120) * 5) - 2;
  const base = y + 14 + Math.floor(hash2(tx, ty, 129) * 3);
  const topShift = Math.floor(hash2(tx, ty, 128) * 4);
  const tone = hash2(tx, ty, 121) > 0.5;
  switch (t.obstacle) {
    case 'round': {
      const forest = t.biome === 'floresta';
      const crownY = y + (forest ? 4 : 7) + Math.floor(hash2(tx, ty, 122) * 3);
      const size = (forest ? 8 : 6) + Math.floor(hash2(tx, ty, 123) * 3);
      px(pen, tree.shadow, cx - 6, base - 2, 14, 4);
      px(pen, tree.trunk, cx - 1, crownY, 4, base - crownY + 1);
      px(pen, 'rgba(0,0,0,.25)', cx + 2, crownY, 1, base - crownY + 1);
      disc(pen, tree.outline, cx, crownY, size + 1);
      disc(pen, tree.body, cx + 2, crownY + 1, size - 1);
      disc(pen, tone ? tree.mid : tree.body, cx - 2, crownY - 2, size - 2);
      disc(pen, tree.mid, cx + 2, crownY - 3, size - 4);
      px(pen, tree.hi, cx - 4, crownY - 4, 3);
      px(pen, tree.hi, cx - 5, crownY - 3, 2);
      px(pen, tree.hi, cx + 3, crownY - 3, 2);
      if (forest && tone) px(pen, '#aac178', cx - 2, crownY + 2, 2);
      break;
    }
    case 'pine': case 'snowpine': {
      px(pen, tree.shadow, cx - 5, base - 1, 11, 3);
      px(pen, tree.trunk, cx - 1, base - 4, 3, 4);
      const snow = t.obstacle === 'snowpine';
      for (let layer = 0; layer < 3; layer += 1) {
        const top = y - 3 + topShift + layer * 4;
        const half = 4 + layer * 2;
        pen.fillStyle = tree.outline;
        pen.beginPath(); pen.moveTo(cx, top - 1); pen.lineTo(cx - half - 1, top + 6); pen.lineTo(cx + half + 1, top + 6); pen.closePath(); pen.fill();
        pen.fillStyle = tone ? tree.body : tree.mid;
        pen.beginPath(); pen.moveTo(cx, top); pen.lineTo(cx - half, top + 5); pen.lineTo(cx + half, top + 5); pen.closePath(); pen.fill();
        if (snow) {
          px(pen, tone ? tree.hi : '#c5dfe6', cx - 2, top + 1, 4, 2);
          px(pen, tone ? '#c5dfe6' : '#8dbbbf', cx - half + 1, top + 4, half);
        }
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
      const trunkHeight = 11 + topShift;
      const trunkX = (i: number) => cx - 1 + Math.round(Math.sin(i / trunkHeight * 2.1) * 2);
      for (let i = 0; i <= trunkHeight; i += 1) px(pen, i % 2 ? tree.trunk : '#a47a46', trunkX(i), base - i, 2, 1);
      const topX = trunkX(trunkHeight);
      const topY = base - trunkHeight;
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
      pen.beginPath(); pen.moveTo(cx + topShift - 2, y - 5 + topShift); pen.lineTo(cx - 8, base); pen.lineTo(cx + 8, base); pen.closePath(); pen.fill();
      pen.fillStyle = tone ? tree.body : tree.mid;
      pen.beginPath(); pen.moveTo(cx + topShift - 1, y - 3 + topShift); pen.lineTo(cx - 6, base - 1); pen.lineTo(cx + 6, base - 1); pen.closePath(); pen.fill();
      px(pen, tone ? tree.hi : tree.mid, cx, y + 2 + topShift, 1, 5);
      px(pen, tone ? '#a84f37' : tree.hi, cx + 2, y + 8 + topShift, 1, 3);
      break;
    }
    case 'wall': {
      px(pen, tree.outline, x, y, artTile, artTile);
      px(pen, tone ? tree.body : tree.mid, x, y + 2, 16, 10);
      const ledge = Math.floor(hash2(tx, ty, 124) * 7);
      px(pen, tree.hi, x + ledge, y + 2, 8, 1);
      px(pen, tree.body, x + ledge + 2, y + 3, 6, 3);
      px(pen, tree.trunk, x, y + 10, 16, 3);
      px(pen, tree.mid, x + 2, y + 12, 5);
      if (hash2(tx, ty, 125) < .09) {
        px(pen, '#6975a5', x + 9, y + 5, 4, 2);
        px(pen, '#9adbd9', x + 10, y + 4, 2, 2);
      }
      break;
    }
    case 'pylon': {
      px(pen, tree.shadow, cx - 5, base - 1, 11, 3);
      px(pen, tree.trunk, cx - 2, base - 15, 4, 15);
      px(pen, tree.body, cx - 1, base - 15, 2, 15);
      px(pen, tree.mid, cx - 5, base - 13, 10, 2);
      px(pen, tree.mid, cx - 4, base - 9, 8, 2);
      px(pen, tone ? tree.hi : '#9aaebc', cx - 1, base - 18, 3, 3);
      if (tone) px(pen, 'rgba(95,211,255,.24)', cx - 3, base - 20, 7, 7);
      break;
    }
    default: {
      // Cogumelo gigante brilhante.
      px(pen, tree.shadow, cx - 6, base - 1, 13, 3);
      px(pen, tree.trunk, cx - 2, base - 7, 5, 7);
      px(pen, 'rgba(0,0,0,.12)', cx + 1, base - 7, 2, 7);
      y += topShift;
      if (tone) disc(pen, 'rgba(255,214,255,.19)', cx, y + 4, 10);
      const radius = 7 + Math.floor(hash2(tx, ty, 123) * 3);
      px(pen, tree.outline, cx - radius, y + 4, radius * 2 + 1, 5);
      px(pen, tree.body, cx - radius + 2, y + 1, radius * 2 - 3, 7);
      px(pen, tone ? tree.mid : '#9578d6', cx - radius + 4, y - 1, radius * 2 - 7, 5);
      px(pen, tone ? tree.hi : '#c2b4f0', cx - 3, y + 1, 3, 2);
      px(pen, tone ? tree.hi : '#c2b4f0', cx + 3, y + 4, 2, 2);
      px(pen, '#6c5098', cx - radius + 2, y + 8, radius * 2 - 3);
    }
  }
}

function rockTile(pen: Pen, t: Theme, x: number, y: number, tx: number, ty: number) {
  const { rock } = t;
  const shift = Math.floor(hash2(tx, ty, 127) * 3);
  px(pen, rock.shadow, x + 2, y + 12, 13, 3);
  px(pen, rock.d, x + 2 + shift, y + 7, 12 - shift, 6);
  px(pen, rock.a, x + 3 + shift, y + 5, 10 - shift, 7);
  px(pen, rock.b, x + 4 + shift, y + 4, 8 - shift, 5);
  px(pen, rock.c, x + 4 + shift, y + 4, 4, 2);
  px(pen, rock.b, x + 12, y + 11, 3, 2);
}

function fenceTile(pen: Pen, t: Theme, zone: Zone, x: number, y: number, tx: number, ty: number) {
  groundTile(pen, t, x, y, tx, ty);
  const at = (dx: number, dy: number) => tileAt(zone, tx + dx, ty + dy) === terrain.fence;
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
  px(pen, b.wallDark, left + width - 4, top + 24, 4, height - 24);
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
    if (t.biome === 'campina') {
      pen.strokeStyle = b.doorDark;
      pen.lineWidth = 2;
      pen.beginPath();
      pen.moveTo(doorX + 1, doorY + 1); pen.lineTo(doorX + 23, doorY + 27);
      pen.moveTo(doorX + 23, doorY + 1); pen.lineTo(doorX + 1, doorY + 27);
      pen.stroke();
    } else {
      const panel = t.biome === 'pico' ? '#c98b61' : b.doorDark;
      px(pen, panel, doorX + 3, doorY + 4, 7, 11);
      px(pen, panel, doorX + 14, doorY + 4, 7, 11);
      px(pen, b.wallDark, doorX + 11, doorY + 1, 2, 27);
      px(pen, b.trim, doorX + 8, doorY + 19, 2, 2);
      px(pen, b.trim, doorX + 14, doorY + 19, 2, 2);
    }
  }
  detailLandmark(pen, t, { left, top, width, height });
}

function drawGate(pen: Pen, t: Theme, gate: Gate) {
  const left = gate.x * artTile;
  const top = gate.y * artTile;
  const width = gate.w * artTile;
  const height = gate.h * artTile;
  px(pen, t.trail.a, left, top, width, height);
  pen.fillStyle = t.trail.dark;
  const vertical = gate.side === 'n' || gate.side === 's';
  const outward = gate.side === 'n' ? [0, -1] : gate.side === 's' ? [0, 1] : gate.side === 'w' ? [-1, 0] : [1, 0];
  const span = vertical ? gate.w : gate.h;
  for (const i of [1, span - 2]) {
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
    const { rock, building } = t;
    px(pen, 'rgba(0,0,0,.3)', x + 2, y + 18, 14, 4);
    px(pen, rock.a, x + 1, y - 10, 14, 30);
    px(pen, rock.b, x + 3, y - 10, 5, 30);
    px(pen, rock.d, x + 11, y - 10, 4, 30);
    px(pen, rock.c, x - 1, y - 14, 18, 6);
    px(pen, rock.d, x - 1, y - 9, 18, 2);
    px(pen, building.roof, x + 5, y - 3, 6, 10);
    px(pen, building.trim, x + 6, y - 2, 3, 6);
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
        case terrain.tall: tallTile(pen, t, zone, x, y, tx, ty); break;
        case terrain.flowers: decorTile(pen, t, x, y, tx, ty); break;
        case terrain.trail: case terrain.gate: trailTile(pen, t, zone, x, y, tx, ty); break;
        case terrain.water: liquidTile(pen, t, zone, x, y, tx, ty); break;
        case terrain.bridge: bridgeTile(pen, t, zone, x, y, tx, ty); break;
        case terrain.tree: groundTile(pen, t, x, y, tx, ty, true); break;
        case terrain.fence: fenceTile(pen, t, zone, x, y, tx, ty); break;
        default: groundTile(pen, t, x, y, tx, ty);
      }
    }
  }
  for (let ty = 0; ty < zone.rows; ty += 1) {
    for (let tx = 0; tx < zone.cols; tx += 1) {
      if (zone.tiles[ty * zone.cols + tx] === terrain.rock) rockTile(pen, t, tx * artTile, ty * artTile, tx, ty);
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
