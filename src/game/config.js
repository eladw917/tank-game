import { WeaponMode } from "./types";
export const WORLD_WIDTH = 120;
export const WORLD_HEIGHT = 90;
export const CONFIG = {
    tank: {
        maxHp: 150,
        moveSpeed: 20,
        radius: 1.5,
    },
    rifleEnemy: {
        maxHp: 35,
        moveSpeed: 7,
        radius: 1.0,
        detectionRange: 24,
        attackRange: 12,
        disengageRange: 34,
        fireCooldown: 1.2,
        damage: 8,
        projectileSpeed: 26,
        projectileRange: 20,
    },
};
export const WEAPON_PROFILES = {
    [WeaponMode.MachineGun]: {
        cooldown: 0.12,
        damage: 10,
        speed: 50,
        range: 28,
        radius: 0.25,
    },
    [WeaponMode.Cannon]: {
        cooldown: 0.7,
        damage: 35,
        speed: 36,
        range: 40,
        radius: 0.45,
    },
};
