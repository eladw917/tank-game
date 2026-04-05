import { WEAPON_PROFILES } from "./config";
import { clone, distanceSq } from "./math";
import {
  EnemyAIState,
  Faction,
  GameState,
  Projectile,
  RifleEnemy,
  Tank,
  Vec2,
  WeaponMode,
  WeaponProfile,
} from "./types";

let nextId = 1;
const makeId = (prefix: string): string => `${prefix}-${nextId++}`;

export const toggleWeaponMode = (current: WeaponMode): WeaponMode =>
  current === WeaponMode.MachineGun ? WeaponMode.Cannon : WeaponMode.MachineGun;

export const getWeaponProfile = (mode: WeaponMode): WeaponProfile => WEAPON_PROFILES[mode];

export const computeHullAngle = (
  currentHullAngle: number,
  velocityX: number,
  velocityY: number,
  reverseThreshold = -0.95,
): number => {
  const speed = Math.hypot(velocityX, velocityY);
  if (speed < 0.01) {
    return currentHullAngle;
  }

  const desiredHullAngle = Math.atan2(velocityY, velocityX);
  const normX = velocityX / speed;
  const normY = velocityY / speed;
  const forwardX = Math.cos(currentHullAngle);
  const forwardY = Math.sin(currentHullAngle);
  const dot = forwardX * normX + forwardY * normY;

  // Treat only near-opposite movement as reverse; allow regular turns.
  if (dot <= reverseThreshold) {
    return currentHullAngle;
  }
  return desiredHullAngle;
};

export const computeMissionState = (
  tankHp: number,
  aliveEnemies: number,
  hasEliminationObjective = true,
): GameState => {
  if (tankHp <= 0) {
    return GameState.Lost;
  }
  if (hasEliminationObjective && aliveEnemies <= 0) {
    return GameState.Won;
  }
  return GameState.Playing;
};

export const createTankProjectile = (tank: Tank, turretWorldAngle = tank.turretAngle): Projectile => {
  const profile = getWeaponProfile(tank.weaponMode);
  const direction = {
    x: Math.cos(turretWorldAngle),
    y: Math.sin(turretWorldAngle),
  };
  return {
    id: makeId("proj-player"),
    position: {
      x: tank.position.x + direction.x * (tank.radius + 0.6),
      y: tank.position.y + direction.y * (tank.radius + 0.6),
    },
    direction,
    speed: profile.speed,
    range: profile.range,
    travelled: 0,
    damage: profile.damage,
    radius: profile.radius,
    faction: Faction.Player,
  };
};

export const createEnemyProjectile = (
  enemy: RifleEnemy,
  target: Vec2,
  speed: number,
  range: number,
  damage: number,
): Projectile => {
  const raw = {
    x: target.x - enemy.position.x,
    y: target.y - enemy.position.y,
  };
  const len = Math.hypot(raw.x, raw.y) || 1;
  const direction = {
    x: raw.x / len,
    y: raw.y / len,
  };
  return {
    id: makeId("proj-enemy"),
    position: {
      x: enemy.position.x + direction.x * (enemy.radius + 0.4),
      y: enemy.position.y + direction.y * (enemy.radius + 0.4),
    },
    direction,
    speed,
    range,
    travelled: 0,
    damage,
    radius: 0.2,
    faction: Faction.Enemy,
  };
};

export const chooseNewPatrolPoint = (from: Vec2, worldWidth: number, worldHeight: number): Vec2 => {
  const patrolRadius = 12;
  const angle = Math.random() * Math.PI * 2;
  const distance = patrolRadius * (0.4 + Math.random() * 0.6);
  const x = Math.min(worldWidth - 2, Math.max(2, from.x + Math.cos(angle) * distance));
  const y = Math.min(worldHeight - 2, Math.max(2, from.y + Math.sin(angle) * distance));
  return { x, y };
};

export const updateEnemyState = (
  enemy: RifleEnemy,
  tankPosition: Vec2,
  hasLineOfSight: boolean,
  detectionRange: number,
  attackRange: number,
  disengageRange: number,
): EnemyAIState => {
  const distSq = distanceSq(enemy.position, tankPosition);
  const detectionSq = detectionRange * detectionRange;
  const attackSq = attackRange * attackRange;
  const disengageSq = disengageRange * disengageRange;

  if (hasLineOfSight && distSq <= attackSq) {
    return EnemyAIState.Attack;
  }
  if (hasLineOfSight && distSq <= detectionSq) {
    return EnemyAIState.Chase;
  }
  if (enemy.aiState !== EnemyAIState.Patrol && distSq <= disengageSq) {
    return EnemyAIState.Chase;
  }
  return EnemyAIState.Patrol;
};

export const snapshotLastKnown = (enemy: RifleEnemy, tankPos: Vec2): RifleEnemy => ({
  ...enemy,
  lastKnownTankPos: clone(tankPos),
});
