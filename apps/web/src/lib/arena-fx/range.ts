// Prévia do alcance: o desenho segue as mesmas medidas que o motor usa para acertar.
import { aimOf, coveredFoes, type Arena } from '@pokesim-evolution/engine';

const TAU = Math.PI * 2;

/** Mostra no chão onde o golpe do `slot` pega; fica amarelo quando o alvo está dentro. */
export function drawRange(g: CanvasRenderingContext2D, tile: number, arena: Arena, slot: number) {
  const { player } = arena;
  const { shape } = arena.moves[slot]!;
  const [fx, fy] = aimOf(arena, slot);
  const angle = Math.atan2(fy, fx);
  const covered = coveredFoes(arena, slot);
  const hits = covered.length > 0;
  const color = hits ? '#ffd23f' : '#ffffff';

  const paint = (path: () => void, fill = 0.22) => {
    g.beginPath();
    path();
    g.globalAlpha = fill;
    g.fill();
    g.globalAlpha = 0.9;
    g.stroke();
  };
  const circle = (x: number, y: number, radius: number) => g.arc(x * tile, y * tile, radius * tile, 0, TAU);
  /** faixa reta à frente do jogador */
  const lane = (length: number, half: number) => {
    const point = (ahead: number, aside: number) => [(player.x + fx * ahead - fy * aside) * tile, (player.y + fy * ahead + fx * aside) * tile] as const;
    g.moveTo(...point(0, -half));
    g.lineTo(...point(length, -half));
    g.lineTo(...point(length, half));
    g.lineTo(...point(0, half));
    g.closePath();
  };

  g.save();
  g.fillStyle = color;
  g.strokeStyle = color;
  g.lineWidth = tile * 0.07;
  if (shape.kind === 'melee') paint(() => lane(shape.range, 0.4));
  else if (shape.kind === 'dash') paint(() => lane(shape.distance, player.radius));
  else if (shape.kind === 'projectile') {
    paint(() => lane(shape.range, 0.25));
    if (shape.splash) {
      g.setLineDash([tile * 0.25, tile * 0.18]);
      paint(() => circle(player.x + fx * shape.range, player.y + fy * shape.range, shape.splash!), 0.14);
    }
  } else if (shape.kind === 'cone') {
    const half = (shape.angle * Math.PI) / 360;
    paint(() => {
      g.moveTo(player.x * tile, player.y * tile);
      g.arc(player.x * tile, player.y * tile, shape.range * tile, angle - half, angle + half);
      g.closePath();
    });
  } else if (shape.kind === 'area') paint(() => circle(player.x, player.y, shape.radius));
  else paint(() => circle(player.x, player.y, player.radius + 0.3));

  if (hits) {
    g.setLineDash([]);
    g.globalAlpha = 1;
    for (const { body } of covered) {
      g.beginPath();
      circle(body.x, body.y, body.radius + 0.15);
      g.stroke();
    }
  }
  g.restore();
}
