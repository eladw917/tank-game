import "./style.css";
import { TankGame } from "./game/game";

const app = document.getElementById("app");

if (!app) {
  throw new Error("Missing #app container");
}

const game = new TankGame(app);
game.start();
