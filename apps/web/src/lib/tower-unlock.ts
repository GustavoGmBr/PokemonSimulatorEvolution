import { wildBadges } from './wild';

export const towerBadges = 4;
export const towerUnlocked = (progress: { badges: number; cycle?: number }) => wildBadges(progress) >= towerBadges;
