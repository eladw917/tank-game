import { WEAPON_PROFILES } from "./config";
import { clone, distanceSq } from "./math";
import { EnemyAIState, Faction, GameState, WeaponMode, } from "./types";
let nextId = 1;
const makeId = (prefix) => `${prefix}-${nextId++}`;
export const toggleWeaponMode = (current) => current === WeaponMode.MachineGun ? WeaponMode.Cannon : WeaponMode.MachineGun;
export const getWeaponProfile = (mode) => WEAPON_PROFILES[mode];
export const computeHullAngle = (currentHullAngle, velocityX, velocityY, reverseThreshold = -0.95) => {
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
export const computeMissionState = (tankHp, aliveEnemies, hasEliminationObjective = true) => {
    if (tankHp <= 0) {
        return GameState.Lost;
    }
    if (hasEliminationObjective && aliveEnemies <= 0) {
        return GameState.Won;
    }
    return GameState.Playing;
};
export const createTankProjectile = (tank, turretWorldAngle = tank.turretAngle) => {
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
export const createEnemyProjectile = (enemy, target, speed, range, damage) => {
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
export const chooseNewPatrolPoint = (from, worldWidth, worldHeight) => {
    const patrolRadius = 12;
    const angle = Math.random() * Math.PI * 2;
    const distance = patrolRadius * (0.4 + Math.random() * 0.6);
    const x = Math.min(worldWidth - 2, Math.max(2, from.x + Math.cos(angle) * distance));
    const y = Math.min(worldHeight - 2, Math.max(2, from.y + Math.sin(angle) * distance));
    return { x, y };
};
export const updateEnemyState = (enemy, tankPosition, hasLineOfSight, detectionRange, attackRange, disengageRange) => {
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
export const snapshotLastKnown = (enemy, tankPos) => ({
    ...enemy,
    lastKnownTankPos: clone(tankPos),
});
