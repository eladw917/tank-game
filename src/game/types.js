export var WeaponMode;
(function (WeaponMode) {
    WeaponMode["MachineGun"] = "machineGun";
    WeaponMode["Cannon"] = "cannon";
})(WeaponMode || (WeaponMode = {}));
export var Faction;
(function (Faction) {
    Faction["Player"] = "player";
    Faction["Enemy"] = "enemy";
})(Faction || (Faction = {}));
export var EnemyAIState;
(function (EnemyAIState) {
    EnemyAIState["Patrol"] = "patrol";
    EnemyAIState["Chase"] = "chase";
    EnemyAIState["Attack"] = "attack";
})(EnemyAIState || (EnemyAIState = {}));
export var GameState;
(function (GameState) {
    GameState["Playing"] = "playing";
    GameState["Won"] = "won";
    GameState["Lost"] = "lost";
})(GameState || (GameState = {}));
