export type InputAction =
  | "moveUp"
  | "moveDown"
  | "moveLeft"
  | "moveRight"
  | "turretLeft"
  | "turretRight"
  | "fire"
  | "switchWeapon"
  | "restart";

export type InputBindings = Record<InputAction, string[]>;

export const defaultBindings: InputBindings = {
  moveUp: ["ArrowUp"],
  moveDown: ["ArrowDown"],
  moveLeft: ["ArrowLeft"],
  moveRight: ["ArrowRight"],
  turretLeft: ["KeyA"],
  turretRight: ["KeyD"],
  fire: ["Space"],
  switchWeapon: ["Tab"],
  restart: ["KeyR"],
};

export const keyToAction = (code: string, bindings: InputBindings): InputAction | null => {
  const actions = Object.keys(bindings) as InputAction[];
  for (const action of actions) {
    if (bindings[action].includes(code)) {
      return action;
    }
  }
  return null;
};

export class InputState {
  private pressedActions = new Set<InputAction>();
  private justPressedActions = new Set<InputAction>();

  constructor(private readonly bindings: InputBindings = defaultBindings) {}

  onKeyDown = (event: KeyboardEvent): void => {
    const action = keyToAction(event.code, this.bindings);
    if (!action) {
      return;
    }
    if (!this.pressedActions.has(action)) {
      this.justPressedActions.add(action);
    }
    this.pressedActions.add(action);
    event.preventDefault();
  };

  onKeyUp = (event: KeyboardEvent): void => {
    const action = keyToAction(event.code, this.bindings);
    if (!action) {
      return;
    }
    this.pressedActions.delete(action);
    event.preventDefault();
  };

  isPressed(action: InputAction): boolean {
    return this.pressedActions.has(action);
  }

  isJustPressed(action: InputAction): boolean {
    return this.justPressedActions.has(action);
  }

  clearJustPressed(): void {
    this.justPressedActions.clear();
  }

  reset(): void {
    this.pressedActions.clear();
    this.justPressedActions.clear();
  }
}
