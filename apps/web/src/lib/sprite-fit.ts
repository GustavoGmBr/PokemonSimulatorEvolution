import type { CSSProperties } from 'react';
import fits from './sprite-fit.json';

/** Tamanho de cada Pokémon no mapa, medido pelo desenho e pela altura da espécie (veja scripts/gerar-escala-sprites.py). */
const table = fits as unknown as Record<string, [number, number]>;

/** Estilo da caixa do sprite no mapa: lado em tiles e quanto do quadro fica abaixo dos pés (para os pés ficarem no ponto certo). */
export function bodyFit(sprite: string | undefined): CSSProperties {
  const fit = sprite ? table[sprite] : undefined;
  return fit ? ({ '--body': fit[0], '--drop': fit[1] } as CSSProperties) : {};
}

/**
 * Folhas de andar com as linhas em outra ordem. O padrão é frente, esquerda, direita, costas (0 a 3);
 * o Dreepy vem como frente, costas, esquerda, direita. A tabela dá a linha de cada direção do jogo.
 */
const rowOrders: Record<string, readonly [number, number, number, number]> = {
  DREEPY: [0, 2, 3, 1],
};

/** Marca da folha de linhas trocadas, para a caixa do sprite (vazia quando a ordem é a padrão). */
export const sheetRowsOf = (sprite: string | undefined) => (sprite && rowOrders[sprite] ? sprite : undefined);

/** Linha da folha para a direção (0 frente, 1 esquerda, 2 direita, 3 costas). */
export function sheetRow(rows: string | undefined, facing: number) {
  return (rows ? rowOrders[rows]?.[facing] : undefined) ?? facing;
}
