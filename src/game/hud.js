import { GameState, WeaponMode } from "./types";
export class Hud {
    root;
    hpValue;
    weaponValue;
    enemiesValue;
    statusValue;
    constructor(parent) {
        this.root = document.createElement("div");
        this.root.className = "hud";
        this.hpValue = this.makeRow("HP");
        this.weaponValue = this.makeRow("Weapon");
        this.enemiesValue = this.makeRow("Enemies");
        this.statusValue = document.createElement("div");
        this.statusValue.className = "hud-status";
        this.statusValue.textContent = "Mission: Eliminate all hostiles";
        this.root.appendChild(this.statusValue);
        parent.appendChild(this.root);
    }
    update(hp, maxHp, weaponMode, enemiesRemaining, gameState, hasEliminationObjective) {
        this.hpValue.textContent = `${Math.max(0, Math.round(hp))}/${maxHp}`;
        this.weaponValue.textContent = weaponMode === WeaponMode.MachineGun ? "Machine Gun" : "Cannon";
        this.enemiesValue.textContent = hasEliminationObjective ? String(enemiesRemaining) : "--";
        this.statusValue.classList.remove("hud-win", "hud-lose");
        if (gameState === GameState.Playing) {
            this.statusValue.textContent = hasEliminationObjective
                ? "Mission: Eliminate all hostiles"
                : "Training: Move tank, rotate turret, and fire. Press R to reset.";
        }
        else if (gameState === GameState.Won) {
            this.statusValue.textContent = "Victory! Press R to restart.";
            this.statusValue.classList.add("hud-win");
        }
        else {
            this.statusValue.textContent = "Tank destroyed. Press R to restart.";
            this.statusValue.classList.add("hud-lose");
        }
    }
    dispose() {
        this.root.remove();
    }
    makeRow(labelText) {
        const row = document.createElement("div");
        row.className = "hud-row";
        const label = document.createElement("span");
        label.textContent = labelText;
        row.appendChild(label);
        const value = document.createElement("span");
        value.textContent = "--";
        row.appendChild(value);
        this.root.appendChild(row);
        return value;
    }
}
