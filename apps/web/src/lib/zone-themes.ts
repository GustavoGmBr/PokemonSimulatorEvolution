// Visual de cada bioma: cores e formas que o desenhador (zone-art.ts) usa para pintar a zona.
import type { WildMapId } from '@pokesim-evolution/data/wild-maps';

export type Obstacle = 'round' | 'pine' | 'snowpine' | 'dead' | 'palm' | 'spire' | 'wall' | 'pylon' | 'mushroom';
export type DecorShape = 'flower' | 'spark' | 'shroom' | 'crystal' | 'light' | 'ember';
export type Building = {
  wall: string; wallDark: string; roof: string; roofHi: string; trim: string; door: string; doorDark: string;
  shape: 'gable' | 'flat' | 'ruin' | 'pagoda'; entrance: 'door' | 'hole' | 'arch';
};
export type Theme = {
  biome: WildMapId;
  ground: [string, string]; groundDark: string; spec: [string, string]; darkSpec: [string, string]; seam?: string;
  tall: { base: string; blade: string; tip: string; shade: string };
  decor: { colors: string[]; shape: DecorShape };
  trail: { a: string; b: string; dark: string; light: string; edge: string; mark: 'none' | 'rails' | 'dash' | 'stones' };
  liquid: { a: string; b: string; hi: string; lo: string; shore: string; foam: string };
  plank: { base: string; post: string; hi: string };
  obstacle: Obstacle;
  tree: { outline: string; body: string; mid: string; hi: string; trunk: string; shadow: string };
  rock: { shadow: string; a: string; b: string; c: string; d: string };
  fence: { rail: string; railHi: string; post: string; postHi: string };
  building: Building;
};

const barnBuilding: Building = {
  wall: '#b6382d', wallDark: '#9c2e25', roof: '#5a2d27', roofHi: '#7a3d34', trim: '#e9d9bf', door: '#7c231b', doorDark: '#e9d9bf',
  shape: 'gable', entrance: 'door',
};

/** Campina: o visual original, que serve de base para os outros biomas. */
export const campinaTheme: Theme = {
  biome: 'campina',
  ground: ['#84ba61', '#78ae58'], groundDark: '#487343', spec: ['#689e50', '#a4ce74'], darkSpec: ['#568649', '#3e6340'],
  tall: { base: '#58a63a', blade: '#3c8a2a', tip: '#98e060', shade: '#2f7524' },
  decor: { colors: ['#fff6d0', '#ffd23f', '#ff7aa8', '#ff5a4f', '#b690ff'], shape: 'flower' },
  trail: { a: '#d9bb7c', b: '#d2b274', dark: '#bf9d5c', light: '#e9d29c', edge: '#a9854a', mark: 'none' },
  liquid: { a: '#4b9be2', b: '#4393d9', hi: '#9bd3fa', lo: '#3a82c8', shore: '#e8dca0', foam: '#bfe6f7' },
  plank: { base: '#a8743c', post: '#7c4f27', hi: '#c99557' },
  obstacle: 'round',
  tree: { outline: '#1f5e27', body: '#2f8a36', mid: '#43a447', hi: '#7bd06a', trunk: '#6b4423', shadow: 'rgba(20,60,20,.35)' },
  rock: { shadow: 'rgba(0,0,0,.22)', a: '#6f6f79', b: '#8d8d98', c: '#b7b7c2', d: '#585862' },
  fence: { rail: '#a8743c', railHi: '#cf9a5b', post: '#7a4d24', postHi: '#b27e44' },
  building: barnBuilding,
};

export const themes: Record<WildMapId, Theme> = {
  campina: campinaTheme,
  floresta: {
    ...campinaTheme,
    biome: 'floresta',
    ground: ['#578b61', '#497e57'], groundDark: '#29493d', spec: ['#40704f', '#80a96c'], darkSpec: ['#355b41', '#234337'],
    tall: { base: '#2f7f36', blade: '#1f6a2c', tip: '#79c964', shade: '#175a22' },
    decor: { colors: ['#e0453d', '#f1d36b', '#ffffff'], shape: 'shroom' },
    trail: { a: '#a98a5b', b: '#a18353', dark: '#8a6e44', light: '#c2a674', edge: '#6f5535', mark: 'none' },
    liquid: { a: '#3f8ca6', b: '#3a829b', hi: '#8fd0d8', lo: '#2f6f88', shore: '#7a6a45', foam: '#a8dcd4' },
    tree: { outline: '#193f35', body: '#275e49', mid: '#3a7855', hi: '#6fa772', trunk: '#4e3829', shadow: 'rgba(10,40,27,.35)' },
    building: { wall: '#8a5a32', wallDark: '#6f4626', roof: '#3f6b3a', roofHi: '#558a4a', trim: '#d8c9a3', door: '#4d2e17', doorDark: '#d8c9a3', shape: 'gable', entrance: 'door' },
  },
  litoral: {
    ...campinaTheme,
    biome: 'litoral',
    ground: ['#e9d79d', '#e3d095'], groundDark: '#c9b57a', spec: ['#d1bb7e', '#f6ebc3'], darkSpec: ['#bfa86c', '#ad9758'],
    tall: { base: '#c8c27a', blade: '#8e9a48', tip: '#dfe39a', shade: '#76833a' },
    decor: { colors: ['#ffffff', '#ff9fb8', '#ffd9a0'], shape: 'spark' },
    trail: { a: '#d4be86', b: '#cdb67e', dark: '#b79f67', light: '#e6d4a4', edge: '#a38b55', mark: 'none' },
    liquid: { a: '#259bb2', b: '#2289ad', hi: '#61c5cc', lo: '#24739f', shore: '#80c8b7', foam: '#f5f5d9' },
    obstacle: 'palm',
    tree: { outline: '#245c2a', body: '#3a9a46', mid: '#58b85a', hi: '#9be07a', trunk: '#8a6236', shadow: 'rgba(90,70,30,.3)' },
    rock: { shadow: 'rgba(0,0,0,.2)', a: '#7e7a82', b: '#a39ea6', c: '#cdc8cf', d: '#66626b' },
    building: { wall: '#e8d6a0', wallDark: '#cdb97f', roof: '#c8553d', roofHi: '#e07456', trim: '#fff6dc', door: '#6a4a2a', doorDark: '#fff6dc', shape: 'gable', entrance: 'door' },
  },
  vulcao: {
    ...campinaTheme,
    biome: 'vulcao',
    ground: ['#69504e', '#584347'], groundDark: '#33272f', spec: ['#4c393e', '#87645a'], darkSpec: ['#2f242a', '#4a363b'],
    tall: { base: '#4b3f3b', blade: '#ff6a2a', tip: '#ffc65a', shade: '#2c2422' },
    decor: { colors: ['#ff8a2a', '#ffd23f', '#ff5a2a'], shape: 'ember' },
    trail: { a: '#7d6a5b', b: '#766354', dark: '#5f4e42', light: '#9a8473', edge: '#46382f', mark: 'none' },
    liquid: { a: '#ea572e', b: '#d8422a', hi: '#ffad55', lo: '#ad332d', shore: '#6e3438', foam: '#ffbf59' },
    plank: { base: '#4d4040', post: '#2c2422', hi: '#6b5a58' },
    obstacle: 'spire',
    tree: { outline: '#1c1614', body: '#3a312e', mid: '#554a46', hi: '#ff7a3a', trunk: '#241d1b', shadow: 'rgba(0,0,0,.4)' },
    rock: { shadow: 'rgba(0,0,0,.3)', a: '#46403d', b: '#665e5a', c: '#8a817c', d: '#2e2926' },
    fence: { rail: '#4d4040', railHi: '#6b5a58', post: '#2c2422', postHi: '#554a46' },
    building: { wall: '#4a403d', wallDark: '#3a3230', roof: '#8e2d1c', roofHi: '#b94526', trim: '#d9a066', door: '#302531', doorDark: '#e38d50', shape: 'flat', entrance: 'arch' },
  },
  caverna: {
    ...campinaTheme,
    biome: 'caverna',
    ground: ['#656473', '#55566a'], groundDark: '#312f43', spec: ['#49495d', '#838092'], darkSpec: ['#292a3b', '#464257'],
    tall: { base: '#58524e', blade: '#3d3834', tip: '#a39a92', shade: '#2e2a27' },
    decor: { colors: ['#7ad7ff', '#d68aff', '#ffd27a'], shape: 'crystal' },
    trail: { a: '#8a7a68', b: '#837361', dark: '#6a5c4c', light: '#a89683', edge: '#4f4437', mark: 'rails' },
    liquid: { a: '#2c5f9a', b: '#275790', hi: '#6fb0e8', lo: '#1f4a80', shore: '#5a524c', foam: '#7da8d0' },
    obstacle: 'wall',
    tree: { outline: '#242537', body: '#3d3e52', mid: '#514f67', hi: '#777389', trunk: '#343346', shadow: 'rgba(19,16,35,.35)' },
    rock: { shadow: 'rgba(0,0,0,.3)', a: '#524b47', b: '#716a65', c: '#948c86', d: '#38332f' },
    fence: { rail: '#7a5a34', railHi: '#a2794a', post: '#523a1f', postHi: '#8a6a40' },
    building: { wall: '#5b4630', wallDark: '#46341f', roof: '#3a3330', roofHi: '#524a45', trim: '#a2794a', door: '#0e0c0b', doorDark: '#a2794a', shape: 'flat', entrance: 'hole' },
  },
  pantano: {
    ...campinaTheme,
    biome: 'pantano',
    ground: ['#626f51', '#505f4c'], groundDark: '#36483d', spec: ['#475847', '#788262'], darkSpec: ['#34483f', '#455747'],
    tall: { base: '#4a5a30', blade: '#33441f', tip: '#9aae62', shade: '#27351a' },
    decor: { colors: ['#c58aff', '#8affc6', '#e6b3ff'], shape: 'light' },
    trail: { a: '#7a6a4a', b: '#736444', dark: '#5f5138', light: '#92825c', edge: '#463b28', mark: 'none' },
    liquid: { a: '#426e63', b: '#385f58', hi: '#739782', lo: '#2c4f4b', shore: '#64694b', foam: '#8c9e70' },
    plank: { base: '#6b5233', post: '#4a371f', hi: '#8a6d46' },
    obstacle: 'dead',
    tree: { outline: '#1b1f16', body: '#3d3a2c', mid: '#57523f', hi: '#7a7358', trunk: '#2f2b20', shadow: 'rgba(15,25,10,.4)' },
    rock: { shadow: 'rgba(0,0,0,.25)', a: '#5d5f58', b: '#7b7d74', c: '#9b9d92', d: '#44463f' },
    fence: { rail: '#7d7f78', railHi: '#a2a49a', post: '#5b5d56', postHi: '#8b8d84' },
    building: { wall: '#6d6f68', wallDark: '#55574f', roof: '#3d3f3a', roofHi: '#555751', trim: '#a2a49a', door: '#1a1c18', doorDark: '#a2a49a', shape: 'ruin', entrance: 'arch' },
  },
  tecnologico: {
    ...campinaTheme,
    biome: 'tecnologico',
    ground: ['#768999', '#697d90'], groundDark: '#3a4a5e', spec: ['#566d80', '#a4b6bd'], darkSpec: ['#3e4e65', '#556a7d'], seam: '#526879',
    tall: { base: '#6e7a87', blade: '#2c3440', tip: '#5fd3ff', shade: '#3b4552' },
    decor: { colors: ['#5fe8ff', '#ffe14a', '#ff6a8a'], shape: 'light' },
    trail: { a: '#4f5966', b: '#4a5461', dark: '#3b4450', light: '#6b7683', edge: '#2e3640', mark: 'dash' },
    liquid: { a: '#2fd0e0', b: '#29c4d6', hi: '#b6f6ff', lo: '#1aa0b4', shore: '#566270', foam: '#8aeaf2' },
    plank: { base: '#5a6574', post: '#39424e', hi: '#7e8a99' },
    obstacle: 'pylon',
    tree: { outline: '#20262e', body: '#566270', mid: '#74808e', hi: '#5fd3ff', trunk: '#3b4450', shadow: 'rgba(0,0,0,.3)' },
    rock: { shadow: 'rgba(0,0,0,.25)', a: '#59636f', b: '#7a8592', c: '#a3aebb', d: '#3f4852' },
    fence: { rail: '#f2c230', railHi: '#ffe27a', post: '#39424e', postHi: '#566270' },
    building: { wall: '#d7e0e8', wallDark: '#aeb9c5', roof: '#3b6fc0', roofHi: '#5b8fe0', trim: '#ffffff', door: '#2c3a4d', doorDark: '#5fd3ff', shape: 'flat', entrance: 'door' },
  },
  pico: {
    ...campinaTheme,
    biome: 'pico',
    ground: ['#e7eff2', '#d7e6ef'], groundDark: '#a8c4d6', spec: ['#c5dbe7', '#f7fbf6'], darkSpec: ['#99b8cc', '#c7dbe6'],
    tall: { base: '#d2e1ee', blade: '#a9c2d8', tip: '#ffffff', shade: '#8fb0cc' },
    decor: { colors: ['#9fe6ff', '#ffffff', '#c4b8ff'], shape: 'crystal' },
    trail: { a: '#b9b5ad', b: '#b2aea6', dark: '#9a968e', light: '#d3cfc7', edge: '#7e7a72', mark: 'none' },
    liquid: { a: '#a9dcf0', b: '#9fd3ea', hi: '#ffffff', lo: '#7fbfdc', shore: '#ffffff', foam: '#e4f6fc' },
    plank: { base: '#9a8a76', post: '#6e6050', hi: '#b8a890' },
    obstacle: 'snowpine',
    tree: { outline: '#1f4a3a', body: '#2f6f55', mid: '#3f8a6a', hi: '#ffffff', trunk: '#5a3f26', shadow: 'rgba(60,90,120,.3)' },
    rock: { shadow: 'rgba(40,70,100,.25)', a: '#7f8ea0', b: '#a3b2c4', c: '#e4eef6', d: '#5f6e80' },
    fence: { rail: '#9a7a52', railHi: '#e4eef6', post: '#6e5236', postHi: '#c9d7e3' },
    building: { wall: '#9c6b3f', wallDark: '#7c5330', roof: '#b4392e', roofHi: '#d35446', trim: '#f4ecd8', door: '#4a2c16', doorDark: '#f4ecd8', shape: 'pagoda', entrance: 'door' },
  },
  santuario: {
    ...campinaTheme,
    biome: 'santuario',
    ground: ['#9dc8ae', '#86bba7'], groundDark: '#588d86', spec: ['#76a89a', '#c1dec2'], darkSpec: ['#57877e', '#78aca0'],
    tall: { base: '#86cfa0', blade: '#4fae86', tip: '#d6fff0', shade: '#3f9272' },
    decor: { colors: ['#ff9fe6', '#9ff2ff', '#fff3a0'], shape: 'spark' },
    trail: { a: '#d8d2e8', b: '#d0c9e2', dark: '#b8b0d0', light: '#efeaf8', edge: '#9d94bb', mark: 'stones' },
    liquid: { a: '#66bdd5', b: '#62a9cc', hi: '#b0e8eb', lo: '#528bb9', shore: '#96d8d7', foam: '#e4fbf2' },
    plank: { base: '#cfc8e2', post: '#a79fc2', hi: '#efeaf8' },
    obstacle: 'mushroom',
    tree: { outline: '#5a2f8a', body: '#a15be0', mid: '#c185f0', hi: '#ffd6ff', trunk: '#efe0f5', shadow: 'rgba(80,40,120,.3)' },
    rock: { shadow: 'rgba(60,40,100,.25)', a: '#8a82a8', b: '#aaa2c8', c: '#d0c9ec', d: '#6a6288' },
    fence: { rail: '#cfc8e2', railHi: '#efeaf8', post: '#a79fc2', postHi: '#d0c9ec' },
    building: { wall: '#d8d2e8', wallDark: '#b8b0d0', roof: '#8a5ed0', roofHi: '#ab82ec', trim: '#ffffff', door: '#4a3a7a', doorDark: '#9ff2ff', shape: 'ruin', entrance: 'arch' },
  },
};
