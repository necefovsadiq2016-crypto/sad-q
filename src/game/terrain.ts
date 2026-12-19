import { BattleMapId } from './types';

export const PLAYABLE_RADIUS = 88;
export const TERRAIN_SIZE = 380;

export function groundHeightAt(x: number, z: number, mapId: BattleMapId): number {
  // Smooth rolling valley with natural outer hills forming a scenic basin
  const dist = Math.hypot(x, z);
  const outerRise = Math.max(0, dist - 78);
  const mountainWall = Math.pow(outerRise / 38, 2.05) * 9.5;

  if (mapId === 'steppe') {
    const gentle =
      Math.sin(x * 0.025) * Math.cos(z * 0.022) * 1.4 +
      Math.sin(x * 0.06 + z * 0.04) * 0.5;
    return gentle + mountainWall * 0.65;
  }

  if (mapId === 'siege') {
    // Raised plateau on the enemy north side (negative Z) for the castle wall
    const northSlope = z < -12 ? Math.min(3.8, (-12 - z) * 0.19) : 0;
    const ripples = Math.sin(x * 0.032) * Math.cos(z * 0.03) * 0.9;
    return northSlope + ripples * 0.65 + mountainWall * 0.8;
  }

  // Valley battle: gentle hills flanking center meadow
  const sideRidges = Math.pow(Math.max(0, Math.abs(x) - 24) / 42, 1.5) * 4.2;
  const rolling =
    Math.sin(x * 0.028 + 0.6) * Math.cos(z * 0.024) * 2.1 +
    Math.sin(x * 0.07 - z * 0.05) * 0.65 +
    Math.cos(z * 0.042) * 0.9;
  return rolling + sideRidges + mountainWall;
}

export function getMapPalette(mapId: BattleMapId): {
  fogColor: number;
  fogDensity: number;
  sunColor: number;
  sunIntensity: number;
  hemiSky: number;
  hemiGround: number;
} {
  if (mapId === 'steppe') {
    return {
      fogColor: 0xdcc59b,
      fogDensity: 0.0052,
      sunColor: 0xffebb8,
      sunIntensity: 2.35,
      hemiSky: 0x9ec0df,
      hemiGround: 0x7c643b,
    };
  }
  if (mapId === 'siege') {
    return {
      fogColor: 0xbda78e,
      fogDensity: 0.0058,
      sunColor: 0xffdfa8,
      sunIntensity: 2.15,
      hemiSky: 0x8ea6be,
      hemiGround: 0x5c5342,
    };
  }
  return {
    fogColor: 0xd1c7ac,
    fogDensity: 0.005,
    sunColor: 0xfff0c9,
    sunIntensity: 2.3,
    hemiSky: 0x9ec8e8,
    hemiGround: 0x5b6036,
  };
}
