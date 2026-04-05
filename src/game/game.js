import * as THREE from "three";
import { CONFIG } from "./config";
import { Hud } from "./hud";
import { InputState } from "./input";
import { createCityLevel } from "./level";
import { circleIntersectsCircle, circleIntersectsRect, clampPointToWorld, distanceSq, lineIntersectsBuilding, normalize, sub, vec2 } from "./math";
import { EnemyAIState, Faction, GameState, WeaponMode, } from "./types";
import { chooseNewPatrolPoint, computeMissionState, createEnemyProjectile, createTankProjectile, computeHullAngle, getWeaponProfile, snapshotLastKnown, toggleWeaponMode, updateEnemyState, } from "./systems";
const ENEMIES_ENABLED = true;
export class TankGame {
    root;
    renderer;
    scene;
    camera;
    clock = new THREE.Clock();
    hud;
    input = new InputState();
    level = createCityLevel();
    dynamicGroup = new THREE.Group();
    enemyGroup = new THREE.Group();
    projectileGroup = new THREE.Group();
    buildingGroup = new THREE.Group();
    tankGroup = new THREE.Group();
    tankTurretMesh;
    enemyVisuals = new Map();
    projectileVisuals = new Map();
    tank;
    enemies = [];
    projectiles = [];
    gameState = GameState.Playing;
    rafId = 0;
    hullAngle = 0;
    constructor(root) {
        this.root = root;
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color("#0f1014");
        this.camera = new THREE.OrthographicCamera(0, 1, 1, 0, 0.1, 200);
        this.camera.position.set(this.level.width / 2, this.level.height / 2, 100);
        this.camera.lookAt(this.level.width / 2, this.level.height / 2, 0);
        this.renderer = new THREE.WebGLRenderer({ antialias: false });
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        this.root.appendChild(this.renderer.domElement);
        this.hud = new Hud(this.root);
        this.dynamicGroup.add(this.enemyGroup);
        this.dynamicGroup.add(this.projectileGroup);
        this.dynamicGroup.add(this.tankGroup);
        this.scene.add(this.dynamicGroup);
        this.scene.add(this.buildingGroup);
        this.addEnvironment();
        const hull = this.makeQuad(4.0, 3.2, this.makePixelTexture(["#f0c74a", "#b98424", "#704f1a"]));
        this.tankGroup.add(hull);
        this.tankTurretMesh = this.makeQuad(2.1, 2.1, this.makePixelTexture(["#f6de7e", "#d8b74f", "#9b7629"]));
        this.tankTurretMesh.position.z = 0.02;
        this.tankGroup.add(this.tankTurretMesh);
        const barrel = this.makeQuad(2.5, 0.5, this.makePixelTexture(["#4f3d20", "#8f6e35"]));
        barrel.position.set(1.5, 0, 0.03);
        this.tankTurretMesh.add(barrel);
        this.resetMission();
        this.onResize();
    }
    start() {
        this.onResize();
        window.addEventListener("resize", this.onResize);
        window.addEventListener("keydown", this.input.onKeyDown);
        window.addEventListener("keyup", this.input.onKeyUp);
        this.rafId = window.requestAnimationFrame(this.tick);
    }
    stop() {
        window.removeEventListener("resize", this.onResize);
        window.removeEventListener("keydown", this.input.onKeyDown);
        window.removeEventListener("keyup", this.input.onKeyUp);
        if (this.rafId) {
            window.cancelAnimationFrame(this.rafId);
            this.rafId = 0;
        }
        this.hud.dispose();
        this.renderer.dispose();
    }
    tick = () => {
        const dt = Math.min(this.clock.getDelta(), 0.05);
        this.update(dt);
        this.renderer.render(this.scene, this.camera);
        this.rafId = window.requestAnimationFrame(this.tick);
    };
    update(dt) {
        if (this.input.isJustPressed("restart")) {
            this.resetMission();
            this.input.clearJustPressed();
            return;
        }
        if (this.gameState === GameState.Playing) {
            this.updateTank(dt);
            this.updateEnemies(dt);
            this.updateProjectiles(dt);
            this.resolveRunOverDamage();
        }
        const aliveEnemies = this.enemies.filter((enemy) => enemy.hp > 0).length;
        this.gameState = computeMissionState(this.tank.hp, aliveEnemies, ENEMIES_ENABLED);
        this.syncVisuals();
        this.hud.update(this.tank.hp, this.tank.maxHp, this.tank.weaponMode, aliveEnemies, this.gameState, ENEMIES_ENABLED);
        this.input.clearJustPressed();
    }
    updateTank(dt) {
        const direction = vec2((this.input.isPressed("moveRight") ? 1 : 0) - (this.input.isPressed("moveLeft") ? 1 : 0), (this.input.isPressed("moveUp") ? 1 : 0) - (this.input.isPressed("moveDown") ? 1 : 0));
        const moveDir = normalize(direction);
        this.tank.velocity = moveDir;
        const desired = {
            x: this.tank.position.x + moveDir.x * this.tank.moveSpeed * dt,
            y: this.tank.position.y + moveDir.y * this.tank.moveSpeed * dt,
        };
        this.tank.position = this.resolveMovement(desired, this.tank.position, this.tank.radius);
        this.hullAngle = computeHullAngle(this.hullAngle, this.tank.velocity.x, this.tank.velocity.y);
        const turretSpeed = 2.5;
        if (this.input.isPressed("turretLeft")) {
            this.tank.turretAngle += turretSpeed * dt;
        }
        if (this.input.isPressed("turretRight")) {
            this.tank.turretAngle -= turretSpeed * dt;
        }
        if (this.input.isJustPressed("switchWeapon")) {
            this.tank.weaponMode = toggleWeaponMode(this.tank.weaponMode);
        }
        this.tank.fireCooldown = Math.max(0, this.tank.fireCooldown - dt);
        if (this.input.isPressed("fire") && this.tank.fireCooldown <= 0) {
            const turretWorldAngle = this.hullAngle + this.tank.turretAngle;
            this.projectiles.push(createTankProjectile(this.tank, turretWorldAngle));
            this.tank.fireCooldown = getWeaponProfile(this.tank.weaponMode).cooldown;
            this.spawnProjectileMesh(this.projectiles[this.projectiles.length - 1]);
        }
    }
    updateEnemies(dt) {
        for (const enemy of this.enemies) {
            if (enemy.hp <= 0) {
                continue;
            }
            enemy.fireCooldown = Math.max(0, enemy.fireCooldown - dt);
            const hasLineOfSight = this.hasLineOfSight(enemy.position, this.tank.position);
            enemy.aiState = updateEnemyState(enemy, this.tank.position, hasLineOfSight, CONFIG.rifleEnemy.detectionRange, CONFIG.rifleEnemy.attackRange, CONFIG.rifleEnemy.disengageRange);
            if (hasLineOfSight) {
                const tracked = snapshotLastKnown(enemy, this.tank.position);
                enemy.lastKnownTankPos = tracked.lastKnownTankPos;
            }
            let target = enemy.patrolTarget;
            if (enemy.aiState === EnemyAIState.Patrol) {
                if (distanceSq(enemy.position, enemy.patrolTarget) < 1) {
                    enemy.patrolTarget = chooseNewPatrolPoint(enemy.position, this.level.width, this.level.height);
                }
                target = enemy.patrolTarget;
            }
            if (enemy.aiState === EnemyAIState.Chase || enemy.aiState === EnemyAIState.Attack) {
                target = enemy.lastKnownTankPos;
            }
            if (enemy.aiState !== EnemyAIState.Attack) {
                const move = normalize(sub(target, enemy.position));
                const desired = {
                    x: enemy.position.x + move.x * enemy.moveSpeed * dt,
                    y: enemy.position.y + move.y * enemy.moveSpeed * dt,
                };
                enemy.velocity = move;
                enemy.position = this.resolveMovement(desired, enemy.position, enemy.radius);
            }
            else {
                enemy.velocity = vec2(0, 0);
            }
            if (enemy.aiState === EnemyAIState.Attack && hasLineOfSight && enemy.fireCooldown <= 0) {
                const projectile = createEnemyProjectile(enemy, this.tank.position, CONFIG.rifleEnemy.projectileSpeed, CONFIG.rifleEnemy.projectileRange, CONFIG.rifleEnemy.damage);
                this.projectiles.push(projectile);
                this.spawnProjectileMesh(projectile);
                enemy.fireCooldown = CONFIG.rifleEnemy.fireCooldown;
            }
        }
    }
    updateProjectiles(dt) {
        const survivors = [];
        for (const projectile of this.projectiles) {
            const step = projectile.speed * dt;
            projectile.position.x += projectile.direction.x * step;
            projectile.position.y += projectile.direction.y * step;
            projectile.travelled += step;
            if (projectile.travelled > projectile.range) {
                this.removeProjectileVisual(projectile.id);
                continue;
            }
            let collidedWithBuilding = false;
            for (const building of this.level.buildings) {
                if (circleIntersectsRect(projectile.position, projectile.radius, building)) {
                    collidedWithBuilding = true;
                    break;
                }
            }
            if (collidedWithBuilding) {
                this.removeProjectileVisual(projectile.id);
                continue;
            }
            if (projectile.faction === Faction.Player) {
                let hitEnemy = false;
                for (const enemy of this.enemies) {
                    if (enemy.hp <= 0) {
                        continue;
                    }
                    if (circleIntersectsCircle(projectile.position, projectile.radius, enemy.position, enemy.radius)) {
                        enemy.hp -= projectile.damage;
                        hitEnemy = true;
                        break;
                    }
                }
                if (hitEnemy) {
                    this.removeProjectileVisual(projectile.id);
                    continue;
                }
            }
            else {
                if (this.tank.hp > 0 && circleIntersectsCircle(projectile.position, projectile.radius, this.tank.position, this.tank.radius)) {
                    this.tank.hp -= projectile.damage;
                    this.removeProjectileVisual(projectile.id);
                    continue;
                }
            }
            survivors.push(projectile);
        }
        this.projectiles = survivors;
    }
    resolveRunOverDamage() {
        for (const enemy of this.enemies) {
            if (enemy.hp <= 0) {
                continue;
            }
            if (circleIntersectsCircle(this.tank.position, this.tank.radius, enemy.position, enemy.radius)) {
                enemy.hp = 0;
            }
        }
    }
    syncVisuals() {
        this.tankGroup.position.set(this.tank.position.x, this.tank.position.y, 2);
        this.tankGroup.rotation.z = this.hullAngle;
        this.tankTurretMesh.rotation.z = this.tank.turretAngle;
        for (const enemy of this.enemies) {
            const visual = this.enemyVisuals.get(enemy.id);
            if (!visual) {
                continue;
            }
            if (enemy.hp <= 0) {
                visual.mesh.visible = false;
                continue;
            }
            visual.mesh.visible = true;
            visual.mesh.position.set(enemy.position.x, enemy.position.y, 2);
            if (Math.abs(enemy.velocity.x) > 0.02 || Math.abs(enemy.velocity.y) > 0.02) {
                visual.mesh.rotation.z = Math.atan2(enemy.velocity.y, enemy.velocity.x);
            }
            const turretAngle = Math.atan2(this.tank.position.y - enemy.position.y, this.tank.position.x - enemy.position.x);
            visual.turret.rotation.z = turretAngle - visual.mesh.rotation.z;
        }
        for (const projectile of this.projectiles) {
            const mesh = this.projectileVisuals.get(projectile.id);
            if (!mesh) {
                continue;
            }
            mesh.position.set(projectile.position.x, projectile.position.y, 3);
            mesh.rotation.z = Math.atan2(projectile.direction.y, projectile.direction.x);
        }
    }
    resolveMovement(desired, current, radius) {
        const clampedX = clampPointToWorld({ x: desired.x, y: current.y }, radius, this.level.width, this.level.height);
        const xCandidate = { x: clampedX.x, y: current.y };
        const xFree = !this.isCollidingWithBuildings(xCandidate, radius);
        const resolvedX = xFree ? xCandidate.x : current.x;
        const clampedY = clampPointToWorld({ x: resolvedX, y: desired.y }, radius, this.level.width, this.level.height);
        const yCandidate = { x: resolvedX, y: clampedY.y };
        const yFree = !this.isCollidingWithBuildings(yCandidate, radius);
        const resolvedY = yFree ? yCandidate.y : current.y;
        return { x: resolvedX, y: resolvedY };
    }
    isCollidingWithBuildings(position, radius) {
        for (const building of this.level.buildings) {
            if (circleIntersectsRect(position, radius, building)) {
                return true;
            }
        }
        return false;
    }
    hasLineOfSight(from, to) {
        for (const building of this.level.buildings) {
            if (lineIntersectsBuilding(from, to, building)) {
                return false;
            }
        }
        return true;
    }
    spawnEnemyMesh(enemy) {
        const body = this.makeQuad(1.8, 1.8, this.makePixelTexture(["#a25b4b", "#72392e", "#d18670"]));
        const turret = this.makeQuad(0.95, 0.95, this.makePixelTexture(["#f2bf9f", "#c39072"]));
        turret.position.set(0.15, 0, 0.02);
        body.add(turret);
        body.position.set(enemy.position.x, enemy.position.y, 2);
        this.enemyGroup.add(body);
        this.enemyVisuals.set(enemy.id, { mesh: body, turret });
    }
    spawnProjectileMesh(projectile) {
        const color = projectile.faction === Faction.Player ? "#f4eaa0" : "#ff9898";
        const mesh = this.makeQuad(projectile.radius * 2, projectile.radius * 2, this.makePixelTexture([color, "#402f1f"]));
        mesh.position.set(projectile.position.x, projectile.position.y, 3);
        this.projectileGroup.add(mesh);
        this.projectileVisuals.set(projectile.id, mesh);
    }
    removeProjectileVisual(projectileId) {
        const mesh = this.projectileVisuals.get(projectileId);
        if (!mesh) {
            return;
        }
        this.projectileGroup.remove(mesh);
        mesh.geometry.dispose();
        mesh.material.dispose();
        this.projectileVisuals.delete(projectileId);
    }
    resetMission() {
        for (const visual of this.enemyVisuals.values()) {
            this.enemyGroup.remove(visual.mesh);
            visual.mesh.geometry.dispose();
            visual.mesh.material.dispose();
            visual.turret.geometry.dispose();
            visual.turret.material.dispose();
        }
        this.enemyVisuals.clear();
        for (const projectileMesh of this.projectileVisuals.values()) {
            this.projectileGroup.remove(projectileMesh);
            projectileMesh.geometry.dispose();
            projectileMesh.material.dispose();
        }
        this.projectileVisuals.clear();
        this.tank = {
            id: "tank-player",
            position: { ...this.level.tankSpawn },
            velocity: vec2(0, 0),
            radius: CONFIG.tank.radius,
            hp: CONFIG.tank.maxHp,
            maxHp: CONFIG.tank.maxHp,
            moveSpeed: CONFIG.tank.moveSpeed,
            turretAngle: 0,
            weaponMode: WeaponMode.MachineGun,
            fireCooldown: 0,
        };
        this.hullAngle = 0;
        this.enemies = ENEMIES_ENABLED
            ? this.level.rifleSpawns.map((spawn, index) => {
                const enemy = {
                    id: `rifle-${index + 1}`,
                    position: { ...spawn },
                    velocity: vec2(0, 0),
                    radius: CONFIG.rifleEnemy.radius,
                    hp: CONFIG.rifleEnemy.maxHp,
                    maxHp: CONFIG.rifleEnemy.maxHp,
                    moveSpeed: CONFIG.rifleEnemy.moveSpeed,
                    aiState: EnemyAIState.Patrol,
                    patrolTarget: chooseNewPatrolPoint(spawn, this.level.width, this.level.height),
                    fireCooldown: Math.random() * 0.6,
                    lastKnownTankPos: { ...spawn },
                };
                this.spawnEnemyMesh(enemy);
                return enemy;
            })
            : [];
        this.projectiles = [];
        this.gameState = GameState.Playing;
        this.input.reset();
        this.syncVisuals();
    }
    addEnvironment() {
        const groundTex = this.makePixelTexture(["#262e2f", "#2f3938", "#1f2727", "#364140"], 24);
        groundTex.wrapS = THREE.RepeatWrapping;
        groundTex.wrapT = THREE.RepeatWrapping;
        groundTex.repeat.set(this.level.width / 8, this.level.height / 8);
        const ground = new THREE.Mesh(new THREE.PlaneGeometry(this.level.width, this.level.height), new THREE.MeshBasicMaterial({ map: groundTex }));
        ground.position.set(this.level.width / 2, this.level.height / 2, 0);
        this.scene.add(ground);
        for (const building of this.level.buildings) {
            const buildingMesh = this.makeQuad(building.width, building.height, this.makePixelTexture(["#72757d", "#4a4d55", "#979ca9"]));
            buildingMesh.position.set(building.x, building.y, 1);
            this.buildingGroup.add(buildingMesh);
        }
    }
    makeQuad(width, height, texture) {
        const geometry = new THREE.PlaneGeometry(width, height);
        const material = new THREE.MeshBasicMaterial({ map: texture, transparent: true });
        return new THREE.Mesh(geometry, material);
    }
    makePixelTexture(palette, size = 16) {
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
            throw new Error("2D canvas is unavailable");
        }
        for (let y = 0; y < size; y += 2) {
            for (let x = 0; x < size; x += 2) {
                const index = (x + y * 3 + Math.floor(x * y * 0.25)) % palette.length;
                ctx.fillStyle = palette[index];
                ctx.fillRect(x, y, 2, 2);
            }
        }
        const texture = new THREE.CanvasTexture(canvas);
        texture.minFilter = THREE.NearestFilter;
        texture.magFilter = THREE.NearestFilter;
        texture.generateMipmaps = false;
        return texture;
    }
    onResize = () => {
        const width = this.root.clientWidth || window.innerWidth;
        const height = this.root.clientHeight || window.innerHeight;
        if (width <= 0 || height <= 0) {
            return;
        }
        this.renderer.setSize(width, height);
        const aspect = width / height;
        const worldAspect = this.level.width / this.level.height;
        let viewWidth = this.level.width;
        let viewHeight = this.level.height;
        if (aspect > worldAspect) {
            viewWidth = viewHeight * aspect;
        }
        else {
            viewHeight = viewWidth / aspect;
        }
        this.camera.left = -viewWidth / 2;
        this.camera.right = viewWidth / 2;
        this.camera.top = viewHeight / 2;
        this.camera.bottom = -viewHeight / 2;
        this.camera.position.set(this.level.width / 2, this.level.height / 2, 100);
        this.camera.lookAt(this.level.width / 2, this.level.height / 2, 0);
        this.camera.updateProjectionMatrix();
    };
}
