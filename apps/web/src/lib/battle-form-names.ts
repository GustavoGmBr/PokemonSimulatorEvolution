/** Mega, Primal e G-Max são formas de batalha (as fusões, como Necrozma, continuam permanentes). */
export const isBattleFormName = (name: string) => /-(mega|primal|gmax)(-[xyz])?$/.test(name);
