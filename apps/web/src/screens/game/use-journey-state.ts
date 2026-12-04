import { useCallback, useRef, useState } from 'react';
import type { ChangeGame, GameState } from '@/lib/game-state';
import { guardExpedition } from '@/lib/expedition-lock';
import { deleteSave, saveGameState, type JourneySave } from '@/lib/journey-saves';

/** Estado do jogo em andamento (coleção e progresso): muda na tela na hora e é gravado no save em seguida. */
export function useJourneyState(save: JourneySave): [GameState, ChangeGame, boolean] {
  const [state, setState] = useState<GameState>(() => ({ progress: save.progress, collection: save.collection, wild: save.wild }));
  const [gameOver, setGameOver] = useState(false);
  const latest = useRef(state);
  const over = useRef(false);
  const saveId = save.id;

  const change = useCallback<ChangeGame>((update) => {
    if (over.current) return 'O save foi apagado.';
    const updated = update(latest.current);
    if (typeof updated === 'string') return updated;
    const result = guardExpedition(latest.current, updated);
    if (typeof result === 'string') return result;
    // Morte permanente: sem nenhum Pokémon (a equipe só fica vazia nesse caso), o save é apagado em vez de gravado.
    if (result.progress.mode === 'permadeath' && result.collection.team.length === 0) {
      over.current = true;
      setGameOver(true);
      void deleteSave(saveId).catch(() => undefined);
      return null;
    }
    latest.current = result;
    setState(result);
    void saveGameState(saveId, result).catch(() => undefined);
    return null;
  }, [saveId]);

  return [state, change, gameOver];
}
