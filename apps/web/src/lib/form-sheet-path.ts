import hdSheets from './hd-form-sheets.json';

const hd = new Set<string>(hdSheets);

/**
 * Pasta de onde vem a folha: as formas listadas em hd-form-sheets.json viajam dentro do pacote do jogo (public/formas,
 * geradas por scripts/gerar-formas.py); todo o resto continua em recursos/.
 */
export function sheetPath(sprite: string, shiny: boolean) {
  return `${hd.has(sprite) ? 'formas' : 'recursos'}/${shiny ? 'Shinys' : 'Pokemons'}/${encodeURIComponent(sprite)}.png`;
}
