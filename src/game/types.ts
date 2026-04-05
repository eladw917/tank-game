export type Vec2 = {
  x: number;
  y: number;
};

export enum WeaponMode {
  MachineGun = "machineGun",
  Cannon = "cannon",
}

export enum Faction {
  Player = "player",
  Enemy = "enemy",
}

export enum EnemyAIState {
  Patrol = "patrol",
  Chase = "chase",
  Attack = "attack",
}

export enum GameState {
  Playing = "playing",
  Won = "won",
  Lost = "lost",
}

export type WeaponProfile = {
  cooldown: number;
  damage: number;
  speed: number;
  range: number;
  radius: number;
};

export type Tank = {
  id: string;
  position: Vec2;
  velocity: Vec2;
  radius: number;
  hp: number;
  maxHp: number;
  moveSpeed: number;
  turretAngle: number;
  weaponMode: WeaponMode;
  fireCooldown: number;
};

export type RifleEnemy = {
  id: string;
  position: Vec2;
  velocity: Vec2;
  radius: number;
  hp: number;
  maxHp: number;
  moveSpeed: number;
  aiState: EnemyAIState;
  patrolTarget: Vec2;
  fireCooldown: number;
  lastKnownTankPos: Vec2;
};

export type Projectile = {
  id: string;
  position: Vec2;
  direction: Vec2;
  speed: number;
  range: number;
  travelled: number;
  damage: number;
  radius: number;
  faction: Faction;
};

export type Building = {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
};

export type LevelSpec = {
  width: number;
  height: number;
  tankSpawn: Vec2;
  rifleSpawns: Vec2[];
  buildings: Building[];
};

export type GameConfig = {
  tank: {
    maxHp: number;
    moveSpeed: number;
    radius: number;
  };
  rifleEnemy: {
    maxHp: number;
    moveSpeed: number;
    radius: number;
    detectionRange: number;
    attackRange: number;
    disengageRange: number;
    fireCooldown: number;
    damage: number;
    projectileSpeed: number;
    projectileRange: number;
  };
};
