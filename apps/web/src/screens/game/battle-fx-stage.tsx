import { forwardRef, useEffect, useImperativeHandle, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import type { ArenaId, ArenaSide } from '@pokesim-evolution/data/arenas';
import { arenaLayout } from '@pokesim-evolution/data/arenas';
import { ArenaSpot, BattleArena } from './battle-arena';
import { clearStage, playAnimation, prepareCanvas, FX_W, FX_H, type FxAnimation, type FxPlayback } from '@/lib/battle-fx';
import { hasArenaAnimation, playArenaScene } from '@/lib/arena-stage';
import { sheetRow, sheetRowsOf, spriteFit } from '@/lib/sprite-fit';

export type SpriteState = 'idle' | 'fainted' | 'hidden' | 'captured';

export type CombatSprite = { sheet: string; sprite?: string; shiny?: boolean; art?: string; form?: string };

function BattleSprite({ source, side, state, onActor, pick }: {
  source: CombatSprite; side: ArenaSide; state: SpriteState;
  onActor?: (element: HTMLElement | null) => void; pick?: { label: string; onPick?: () => void };
}) {
  const [failedArt, setFailedArt] = useState<string>();
  const art = source.art !== failedArt ? source.art : undefined;
  const facing = side === 'jogador' ? 2 : 1;
  const pose = spriteFit(source.sprite, source.shiny, facing, source.form, Boolean(art));
  const frame = pick ? Math.min(20, pose.frame * 3.3) : pose.frame * Math.min(5.7, 30 / pose.size);
  const style = {
    '--sprite-frame': `${frame}cqw`, '--sprite-center': pose.centerX, '--sprite-feet': pose.feet,
    '--sprite-row': sheetRow(sheetRowsOf(source.sprite, source.shiny), facing),
  } as CSSProperties;
  const props = {
    className: `battle-sprite${pick ? ' battle-horde-sprite' : ''}`, style,
    'data-side': side, 'data-state': state, 'data-center-x': pose.centerX, 'data-center-y': pose.centerY,
    'data-facing': side === 'jogador' ? 'direita' : 'esquerda',
  };
  const image = (art || source.sheet) && <img key={art ?? source.sheet} src={art ?? source.sheet}
    className={art ? 'battle-form-art' : undefined} alt="" draggable={false}
    onError={art ? () => setFailedArt(art) : undefined} />;
  return (
    <>
      {state === 'idle' && <span className="battle-ground-shadow" aria-hidden="true" style={{ width: `${Math.max(2, frame * pose.bounds[2] * .75)}cqw` }} />}
      {pick ? (
        <button {...props} type="button" aria-label={`Escolher ${pick.label} como alvo`} tabIndex={state === 'idle' ? 0 : -1} onClick={pick.onPick}>
          {image}
        </button>
      ) : <span {...props} ref={onActor}>{image}</span>}
    </>
  );
}

/** Horda: os adversários fora de destaque, menores e ao redor do que está em destaque. Clicar num deles o escolhe como alvo. */
export interface HordeSprite extends CombatSprite { key: string; shadow?: boolean; state: SpriteState; label: string; onPick?: () => void }
/** Deslocamento (fração da arena) de cada acompanhante em relação ao adversário em destaque. */
const hordeOffsets = [[-0.15, 0.06], [0.1, 0.085], [-0.1, -0.07], [0.13, -0.06]] as const;

export interface FxStageHandle {
  /** Toca a animação de um golpe; `attacker` é quem ataca. Resolve quando termina. */
  play(animation: FxAnimation, attacker: 'jogador' | 'adversario', speed?: number, move?: string): Promise<void>;
  /** Centro visível do Pokémon, em porcentagem da arena. */
  body(side: ArenaSide): { x: number; y: number } | undefined;
  stop(): void;
}

/** Arena com os dois Pokémon (folhas de sprites) e a camada onde os golpes são desenhados. */
export const FxStage = forwardRef<FxStageHandle, {
  scene?: ArenaId;
  playerSprite: CombatSprite;
  enemySprite: CombatSprite;
  /** Pokémon Shadow: ganham a aura escura. */
  playerShadow?: boolean;
  enemyShadow?: boolean;
  /** `fainted` some com uma queda; `hidden` ainda não entrou em campo; `captured` foi para dentro da bola. */
  playerState?: SpriteState;
  enemyState?: SpriteState;
  /** Horda: os outros adversários em campo. */
  others?: HordeSprite[];
  /** Camada por cima de tudo (painéis, bola de captura…); posicione com `position: absolute`. */
  overlay?: ReactNode;
  className?: string;
}>(function FxStage({ scene, playerSprite, enemySprite, playerShadow, enemyShadow, playerState = 'idle', enemyState = 'idle', others, overlay, className }, ref) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const shaker = useRef<HTMLDivElement>(null);
  const player = useRef<HTMLElement>(null);
  const enemy = useRef<HTMLElement>(null);
  const smooth = useRef<HTMLCanvasElement>(null);
  const current = useRef<Pick<FxPlayback, 'done' | 'cancel'> | null>(null);
  const seed = useRef(1);

  useEffect(() => { if (canvas.current) prepareCanvas(canvas.current); }, []);
  useEffect(() => () => current.current?.cancel(), []);

  useImperativeHandle(ref, () => {
    const body = (side: ArenaSide) => {
      const actor = side === 'jogador' ? player.current : enemy.current;
      const area = shaker.current?.getBoundingClientRect();
      const box = actor?.getBoundingClientRect();
      if (!area?.width || !area.height || !box || !actor) return;
      return {
        x: (box.left - area.left + box.width * Number(actor.dataset.centerX ?? .5)) / area.width * 100,
        y: (box.top - area.top + box.height * Number(actor.dataset.centerY ?? .5)) / area.height * 100,
      };
    };
    return {
      body,
      async play(animation, attacker, speed = 1, move) {
        if (!canvas.current || !shaker.current) return;
        current.current?.cancel();
        seed.current += 1;
        const logicalBody = (side: ArenaSide) => {
          const point = body(side);
          return point && { x: point.x * FX_W / 100, y: point.y * FX_H / 100 };
        };
        const other = attacker === 'jogador' ? 'adversario' : 'jogador';
        const from = logicalBody(attacker);
        const to = logicalBody(other);
        if (move && smooth.current && from && to && hasArenaAnimation(move)) {
          const actors = { jogador: player.current, adversario: enemy.current };
          current.current = playArenaScene(
            { canvas: smooth.current, scene: shaker.current, attacker: actors[attacker], target: actors[other] },
            move, from, to, speed,
          );
          await current.current.done;
          return;
        }
        const playback = playAnimation(
          { canvas: canvas.current, scene: shaker.current, actors: { jogador: player.current, adversario: enemy.current } },
          animation, attacker, seed.current * 7919, speed, { jogador: logicalBody('jogador'), adversario: logicalBody('adversario') },
        );
        current.current = playback;
        await playback.done;
      },
      stop() {
        current.current?.cancel();
        if (canvas.current && shaker.current) {
          clearStage({ canvas: canvas.current, scene: shaker.current, actors: { jogador: player.current, adversario: enemy.current } });
        }
      },
    };
  }, []);

  return (
    <BattleArena scene={scene} className={className}>
      <div className="battle-arena-shaker" ref={shaker}>
        <ArenaSpot side="jogador" shadow={playerShadow && playerState === 'idle'}>
          <BattleSprite source={playerSprite} side="jogador" state={playerState} onActor={(element) => { player.current = element; }} />
        </ArenaSpot>
        <ArenaSpot side="adversario" shadow={enemyShadow && enemyState === 'idle'}>
          <BattleSprite source={enemySprite} side="adversario" state={enemyState} onActor={(element) => { enemy.current = element; }} />
        </ArenaSpot>
        {others?.map((other, slot) => {
          const [dx, dy] = hordeOffsets[slot % hordeOffsets.length]!;
          const spot = arenaLayout.spots.adversario;
          return (
            <div key={other.key} className="battle-arena-spot" data-side="adversario" data-facing="esquerda" data-shadow={other.shadow && other.state === 'idle' ? 'true' : undefined}
              style={{ left: `${(spot.x + dx) * 100}%`, top: `${(spot.y + dy) * 100}%`, zIndex: Math.round((spot.y + dy) * 100) }}>
              <BattleSprite source={other} side="adversario" state={other.state} pick={other} />
            </div>
          );
        })}
        <canvas className="battle-fx-canvas" ref={canvas} />
        <canvas className="battle-fx-canvas battle-fx-smooth" ref={smooth} />
      </div>
      {overlay}
    </BattleArena>
  );
});
