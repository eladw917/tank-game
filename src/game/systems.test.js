import { describe, expect, test } from "vitest";
import { EnemyAIState, GameState, WeaponMode } from "./types";
import { computeHullAngle, computeMissionState, createTankProjectile, toggleWeaponMode, updateEnemyState, } from "./systems";
describe("systems", () => {
    test("toggles weapon mode", () => {
        expect(toggleWeaponMode(WeaponMode.MachineGun)).toBe(WeaponMode.Cannon);
        expect(toggleWeaponMode(WeaponMode.Cannon)).toBe(WeaponMode.MachineGun);
    });
    test("creates player projectile from turret direction", () => {
        const projectile = createTankProjectile({
            id: "tank",
            position: { x: 10, y: 10 },
            velocity: { x: 0, y: 0 },
            radius: 1.5,
            hp: 100,
            maxHp: 100,
            moveSpeed: 10,
            turretAngle: Math.PI / 2,
            weaponMode: WeaponMode.MachineGun,
            fireCooldown: 0,
        });
        expect(projectile.faction).toBe("player");
        expect(projectile.direction.x).toBeCloseTo(0, 3);
        expect(projectile.direction.y).toBeCloseTo(1, 3);
        expect(projectile.position.x).toBeCloseTo(10, 3);
        expect(projectile.position.y).toBeGreaterThan(10);
    });
    test("transitions enemy AI based on detection and line of sight", () => {
        const enemy = {
            id: "e1",
            position: { x: 0, y: 0 },
            velocity: { x: 0, y: 0 },
            radius: 1,
            hp: 10,
            maxHp: 10,
            moveSpeed: 4,
            aiState: EnemyAIState.Patrol,
            patrolTarget: { x: 0, y: 0 },
            fireCooldown: 0,
            lastKnownTankPos: { x: 0, y: 0 },
        };
        const chase = updateEnemyState(enemy, { x: 8, y: 0 }, true, 12, 4, 20);
        const attack = updateEnemyState(enemy, { x: 3, y: 0 }, true, 12, 4, 20);
        const patrol = updateEnemyState(enemy, { x: 25, y: 0 }, false, 12, 4, 20);
        expect(chase).toBe(EnemyAIState.Chase);
        expect(attack).toBe(EnemyAIState.Attack);
        expect(patrol).toBe(EnemyAIState.Patrol);
    });
    test("computes mission state", () => {
        expect(computeMissionState(0, 5)).toBe(GameState.Lost);
        expect(computeMissionState(20, 0)).toBe(GameState.Won);
        expect(computeMissionState(20, 3)).toBe(GameState.Playing);
        expect(computeMissionState(20, 0, false)).toBe(GameState.Playing);
    });
    test("keeps hull facing when driving in near-opposite reverse", () => {
        const facingRight = 0;
        const stillFacingRight = computeHullAngle(facingRight, -1, 0);
        expect(stillFacingRight).toBeCloseTo(0, 5);
    });
    test("allows normal turning when movement is not opposite", () => {
        const facingDown = -Math.PI / 2;
        const turningToLeft = computeHullAngle(facingDown, -1, 0);
        expect(turningToLeft).toBeCloseTo(Math.PI, 5);
    });
});
