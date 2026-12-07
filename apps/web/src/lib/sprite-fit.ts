import type { CSSProperties } from 'react';
import fits from './sprite-fit.json';

/** Limites da parte visível do sprite, em frações do quadro: esquerda, topo, largura, altura. */
export type SpriteBounds = readonly [number, number, number, number];
type Poses = readonly [SpriteBounds, SpriteBounds, SpriteBounds, SpriteBounds];
type Fit = readonly [size: number, extent: number, normal: Poses, shiny?: Poses];
const table = fits as unknown as Record<string, Fit | undefined>;
const fallbackBounds: SpriteBounds = [.15, .15, .7, .75];
const growth = (form?: string) => form === 'gmax' ? 1.35 : form === 'mega' || form === 'primal' ? 1.12 : 1;

export function spriteFit(sprite: string | undefined, shiny = false, facing = 0, form?: string, art = false) {
  const fit = sprite ? table[sprite] : undefined;
  const size = (fit?.[0] ?? 2.1) * growth(form);
  const rows = shiny ? fit?.[3] ?? fit?.[2] : fit?.[2];
  const bounds = art ? [0, 0, 1, 1] as const : rows?.[sheetRow(sheetRowsOf(sprite, shiny), facing)] ?? fallbackBounds;
  const [x, y, w, h] = bounds;
  return {
    size,
    frame: size / (art ? 1 : fit?.[1] ?? .75),
    bounds,
    centerX: x + w / 2,
    centerY: y + h / 2,
    feet: y + h,
  };
}

/** A folha mantém o mesmo tamanho quando vira. Só o alinhamento muda por direção. */
export function bodyFit(sprite: string | undefined, shiny = false, form?: string): CSSProperties {
  const front = spriteFit(sprite, shiny, 0, form);
  const style: Record<string, number> = { '--body': front.frame };
  for (const face of [0, 1, 2, 3]) {
    const pose = face === 0 ? front : spriteFit(sprite, shiny, face, form);
    style[`--center-${face}`] = pose.centerX;
    style[`--drop-${face}`] = 1 - pose.feet;
  }
  return style as CSSProperties;
}

/** Retratos mantêm a mesma moldura, com escala mais suave para facilitar a leitura. */
export function portraitFit(sprite: string | undefined, shiny: boolean, form?: string, art = false): CSSProperties {
  const pose = spriteFit(sprite, shiny, 0, form, art);
  const visible = Math.min(.9, .34 + pose.size * .115);
  const frame = pose.frame * visible / pose.size;
  return {
    width: `${frame * (art ? 100 : 400)}%`, height: `${frame * (art ? 100 : 400)}%`,
    left: `${50 - pose.centerX * frame * 100}%`, top: `${50 - pose.centerY * frame * 100}%`,
    clipPath: art ? undefined : 'inset(0 75% 75% 0)',
  };
}

/**
 * Folhas de andar com as linhas em outra ordem. O padrão é frente, esquerda, direita, costas (0 a 3);
 * o Dreepy normal vem como frente, costas, esquerda, direita. A folha brilhante segue o padrão.
 */
const rowOrders: Record<string, readonly [number, number, number, number]> = {
  DREEPY: [0, 2, 3, 1],
};

/** Marca da folha de linhas trocadas, para a caixa do sprite (vazia quando a ordem é a padrão). */
export const sheetRowsOf = (sprite: string | undefined, shiny = false) => (!shiny && sprite && rowOrders[sprite] ? sprite : undefined);

/** Linha da folha para a direção (0 frente, 1 esquerda, 2 direita, 3 costas). */
export function sheetRow(rows: string | undefined, facing: number) {
  return (rows ? rowOrders[rows]?.[facing] : undefined) ?? facing;
}
