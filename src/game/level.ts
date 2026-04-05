import { WORLD_HEIGHT, WORLD_WIDTH } from "./config";
import { Building, LevelSpec } from "./types";

const b = (id: string, x: number, y: number, width: number, height: number): Building => ({
  id,
  x,
  y,
  width,
  height,
});

export const createCityLevel = (): LevelSpec => ({
  width: WORLD_WIDTH,
  height: WORLD_HEIGHT,
  tankSpawn: { x: 60, y: 45 },
  rifleSpawns: [
    { x: 26, y: 70 },
    { x: 42, y: 58 },
    { x: 80, y: 72 },
    { x: 98, y: 62 },
    { x: 76, y: 24 },
    { x: 104, y: 18 },
    { x: 58, y: 30 },
    { x: 32, y: 38 },
  ],
  buildings: [
    b("block-a", 26, 20, 18, 10),
    b("block-b", 56, 17, 14, 12),
    b("block-c", 92, 14, 18, 8),
    b("block-d", 18, 47, 12, 18),
    b("block-e", 45, 50, 20, 12),
    b("block-f", 77, 46, 16, 16),
    b("block-g", 106, 44, 10, 20),
    b("block-h", 30, 74, 18, 10),
    b("block-i", 62, 74, 22, 10),
    b("block-j", 98, 75, 16, 12),
  ],
});
