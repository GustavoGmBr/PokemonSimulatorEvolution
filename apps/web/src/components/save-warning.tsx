import { useSyncExternalStore } from 'react';
import { saveFailing, watchSaving } from '@/lib/game-storage';

/** Aviso fixo enquanto o jogo não consegue gravar; some sozinho quando a gravação volta. */
export function SaveWarning() {
  const failing = useSyncExternalStore(watchSaving, saveFailing);
  if (!failing) return null;
  return (
    <p role="alert" className="save-warning">
      <strong>O jogo não está conseguindo salvar.</strong> Suas alterações estão guardadas e serão enviadas assim que o jogo voltar a responder.
      Não feche esta janela. Se o aviso continuar, confira se o jogo ainda está aberto no ícone perto do relógio.
    </p>
  );
}
