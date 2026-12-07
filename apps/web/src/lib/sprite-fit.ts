import type { CSSProperties } from 'react';
import fits from './sprite-fit.json';

/** Tamanho de cada Pokémon no mapa, medido pelo desenho e pela altura da espécie (veja scripts/gerar-escala-sprites.py). */
const table = fits as unknown as Record<string, [number, number]>;

/** Estilo da caixa do sprite no mapa: lado em tiles e quanto do quadro fica abaixo dos pés (para os pés ficarem no ponto certo). */
export function bodyFit(sprite: string | undefined): CSSProperties {
  const fit = sprite ? table[sprite] : undefined;
  return fit ? ({ '--body': fit[0], '--drop': fit[1] } as CSSProperties) : {};
}
