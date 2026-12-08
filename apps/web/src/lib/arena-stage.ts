// Toca no palco por turnos a animação que o Pokémon Evolution Battle usa em tempo real. Uma arena de mentira,
// só com quem ataca e o alvo, roda o golpe; dano, precisão e regras continuam sendo os da batalha por turnos.
import { arenaMoves, newArena, STEP, stepArena, type Loadout } from '@pokesim-evolution/engine';
import { battleMoves } from '@pokesim-evolution/data/battle-data';
import { createArenaFx, LIFT } from './arena-fx';

/** Pixels do palco lógico (300×200) que valem um quadrado da arena. */
const TILE = 17;
const APPROACH = 0.2;
const RETURN = 0.2;
/** Quanto o desenho continua depois do último acontecimento. */
const LINGER = 0.75;
const LIMIT = 3.5;

type Point = { x: number; y: number };

/** Golpe sem desenho na arena (ou que não existe no catálogo) segue com a animação antiga. */
export const hasArenaAnimation = (name: string) => arenaMoves.has(name) && battleMoves.has(name);

const body = {
  level: 50, types: ['normal'] as const, stats: { hp: 9999, atk: 50, def: 200, spa: 50, spd: 200, spe: 50 }, baseSpeed: 50, radius: 0.6,
};

/** A distância (em quadrados) de onde o golpe é dado; `null` quando ele sai do próprio lugar. */
function reachOf({ shape }: Loadout): number | null {
  if (shape.kind === 'melee') return Math.max(1, shape.range * 0.9);
  if (shape.kind === 'cone') return shape.range * 0.85;
  if (shape.kind === 'dash') return shape.distance * 0.8;
  if (shape.kind === 'area') return shape.radius * 0.6;
  return null;
}

/**
 * Prepara a cena de um golpe. `from` e `to` são os centros dos Pokémon em pixels lógicos.
 * `frame(dt)` avança em segundos, desenha e devolve como mexer os sprites; `null` quando acabou.
 */
export function arenaScene(name: string, from: Point, to: Point) {
  // O palco cabe inteiro dentro da arena (28×16), então o canto de um é o canto do outro e o clima cobre a tela toda.
  const toArena = (point: Point) => ({ x: point.x / TILE, y: point.y / TILE + LIFT });
  const home = toArena(from);
  const target = toArena(to);
  const distance = Math.hypot(target.x - home.x, target.y - home.y) || 1;
  const found = arenaMoves.get(name)!;
  // Sem preparo, para o turno não ficar lento; projéteis alcançam o alvo mesmo que o golpe seja curto.
  const shape = found.shape.kind === 'projectile' ? { ...found.shape, range: Math.max(found.shape.range, distance + 1) } : found.shape;
  const move: Loadout = { ...found, windup: 0, shape, data: battleMoves.get(name)! };
  const reach = reachOf(move);
  const walk = reach === null ? 0 : Math.max(0, distance - reach);
  const start = { x: home.x + ((target.x - home.x) / distance) * walk, y: home.y + ((target.y - home.y) / distance) * walk };

  const arena = newArena({ player: body, target: body, moves: [move], effectiveness: () => 1, random: () => 0.5 });
  const place = () => {
    Object.assign(arena.player, start, { facing: target.x >= start.x ? 2 : 1 });
    Object.assign(arena.target, target);
  };
  place();
  // O Dream Eater só pega em quem dorme; a batalha por turnos já conferiu isso.
  if (name === 'dream-eater') arena.target.effects.ailment = { kind: 'sleep', left: 10, bad: false, ticks: 0 };
  const fx = createArenaFx();
  const approach = walk > 0.1 ? APPROACH : 0;
  let time = 0;
  let carry = 0;
  let cast = false;
  let quiet = 0;
  let back: number | null = null;
  let seen = false;
  let last = { ...start };
  let hurt = 0;

  /** Quadrados da arena → pixels lógicos de deslocamento a partir de onde o Pokémon fica. */
  const offset = (at: Point, base: Point) => ({ dx: (at.x - base.x) * TILE, dy: (at.y - base.y) * TILE });

  return {
    arena,
    /** o golpe chegou a sair (e portanto foi desenhado) */
    cast: () => seen,
    frame(dt: number, g: CanvasRenderingContext2D | null, pixels: number) {
      time += dt;
      hurt = Math.max(0, hurt - dt);
      let attacker = offset(home, home);
      if (back !== null) {
        back += dt;
        if (back >= RETURN) return null;
        const left = 1 - back / RETURN;
        const from = offset(last, home);
        attacker = { dx: from.dx * left, dy: from.dy * left };
      } else if (time < approach) {
        const part = time / approach;
        const full = offset(start, home);
        attacker = { dx: full.dx * part, dy: full.dy * part };
      } else {
        carry += dt;
        while (carry >= STEP) {
          carry -= STEP;
          stepArena(arena, { dx: 0, dy: 0, slot: cast ? null : 0 }, STEP);
          cast = true;
          quiet += STEP;
          for (const event of arena.events) {
            fx.react(arena, event);
            if (event.kind === 'cast') seen = true;
            if (event.kind === 'hit' || event.kind === 'burst') quiet = 0;
            if (event.kind === 'hit') hurt = 0.35;
          }
          arena.events = [];
          // O alvo não sai do lugar por causa de empurrões.
          Object.assign(arena.target, target);
          fx.update(STEP);
        }
        last = { x: arena.player.x, y: arena.player.y };
        attacker = offset(last, home);
        const busy = arena.dash || arena.projectiles.length > 0;
        if ((!busy && quiet >= LINGER) || time >= LIMIT) back = 0;
      }

      const [shakeX, shakeY] = fx.shake();
      if (g) {
        const tile = TILE * pixels;
        g.clearRect(0, 0, g.canvas.width, g.canvas.height);
        if (back === null && time >= approach) {
          g.globalAlpha = 0.6;
          fx.drawGround(g, tile, arena);
          g.globalAlpha = 1;
          fx.drawOver(g, tile, arena);
        }
      }
      return { attacker, hurt, shake: { x: shakeX * TILE, y: shakeY * TILE } };
    },
  };
}

export type ArenaStage = {
  canvas: HTMLCanvasElement;
  /** elemento que treme (a própria arena) */
  scene: HTMLElement;
  attacker: HTMLElement | null;
  target: HTMLElement | null;
};

/** Toca a cena sobre a arena por turnos; a promessa resolve ao terminar (ou ao cancelar). */
export function playArenaScene(stage: ArenaStage, name: string, from: Point, to: Point, speed = 1) {
  const { canvas, scene } = stage;
  const width = scene.clientWidth || 300;
  // Resolução da tela, e não os 300×200 do palco antigo, para o desenho sair nítido.
  const ratio = window.devicePixelRatio || 1;
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round((width * ratio * 2) / 3);
  const pixels = canvas.width / 300;
  const css = width / 300;
  const g = canvas.getContext('2d');
  const show = arenaScene(name, from, to);

  const reset = () => {
    g?.clearRect(0, 0, canvas.width, canvas.height);
    for (const element of [stage.attacker, stage.target]) {
      if (!element) continue;
      element.style.transform = '';
      element.style.filter = '';
    }
    scene.style.transform = '';
  };

  let raf = 0;
  let previous = performance.now();
  let cancelled = false;
  let resolve: () => void = () => {};
  const done = new Promise<void>((next) => { resolve = next; });
  const finish = () => { cancelAnimationFrame(raf); reset(); resolve(); };
  const tick = (now: number) => {
    if (cancelled) return finish();
    // Uma aba que ficou parada não pula a animação inteira de uma vez.
    const dt = Math.min(0.05, Math.max(0, now - previous) / 1000);
    previous = now;
    const frame = show.frame(dt * speed, g, pixels);
    if (!frame) return finish();
    const { attacker, hurt, shake } = frame;
    if (stage.attacker) stage.attacker.style.transform = `translate(${attacker.dx * css}px, ${attacker.dy * css}px)`;
    if (stage.target) {
      stage.target.style.transform = hurt > 0 ? `translate(${Math.sin(hurt * 70) * 5 * css * hurt}px, 0)` : '';
      stage.target.style.filter = hurt > 0.2 ? 'brightness(2.2) saturate(.4)' : '';
    }
    scene.style.transform = shake.x || shake.y ? `translate(${shake.x * css}px, ${shake.y * css}px)` : '';
    raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);
  return { done, cancel: () => { cancelled = true; finish(); } };
}
