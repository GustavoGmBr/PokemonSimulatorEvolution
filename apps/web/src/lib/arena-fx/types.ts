import type { GlyphKind, Palette } from '../battle-fx/glyphs';

/** Jeitos de desenhar cada formato de golpe. A chave é o `kind` do formato no motor. */
export const styles = {
  projectile: ['single', 'ball', 'volley', 'cross', 'vortex', 'wisps', 'lance', 'pulse', 'roots', 'beam', 'zap'],
  melee: ['fist', 'claws', 'fangs', 'kick', 'whip', 'blade', 'flurry', 'impact'],
  cone: ['stream', 'waves', 'embers', 'notes', 'torrent'],
  dash: ['wheel', 'trail', 'blitz', 'meteor', 'vee', 'shadow', 'burrow', 'soar'],
  area: ['eruption', 'plume', 'rings', 'dance', 'explosion', 'trap', 'quake', 'tide', 'pillars', 'storm', 'spikes', 'room'],
  self: ['sun', 'shield', 'rain', 'fountain', 'halo', 'garden', 'snowfall', 'sandstorm', 'moon', 'clones'],
} as const;

export type Style = (typeof styles)[keyof typeof styles][number];

/** Como o impacto aparece quando o golpe acerta. */
export type Impact = 'burst' | 'blast' | 'vortex' | 'pillar' | 'puff' | 'splash' | 'strike' | 'freeze' | 'icefall' | 'rockfall' | 'haunt' | 'hearts' | 'meteors' | 'toxic' | 'web' | 'clang' | 'slash' | 'crater' | 'psi' | 'coil';

/** A receita visual de um golpe. Tamanhos em tiles. */
export type Look = {
  style: Style;
  glyph: GlyphKind;
  size?: number;
  count?: number;
  impact?: Impact;
  /** cores próprias; sem isto, as do tipo do golpe */
  palette?: Palette;
  /** segunda forma que acompanha a principal (cones de notas e danças) */
  extra?: GlyphKind;
  /** golpes de dreno: energia volta do alvo para o usuário */
  drain?: boolean;
  /** tremida de tela ao soltar, em tiles */
  shake?: number;
};
