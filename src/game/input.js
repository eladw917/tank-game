export const defaultBindings = {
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
export const keyToAction = (code, bindings) => {
    const actions = Object.keys(bindings);
    for (const action of actions) {
        if (bindings[action].includes(code)) {
            return action;
        }
    }
    return null;
};
export class InputState {
    bindings;
    pressedActions = new Set();
    justPressedActions = new Set();
    constructor(bindings = defaultBindings) {
        this.bindings = bindings;
    }
    onKeyDown = (event) => {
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
    onKeyUp = (event) => {
        const action = keyToAction(event.code, this.bindings);
        if (!action) {
            return;
        }
        this.pressedActions.delete(action);
        event.preventDefault();
    };
    isPressed(action) {
        return this.pressedActions.has(action);
    }
    isJustPressed(action) {
        return this.justPressedActions.has(action);
    }
    clearJustPressed() {
        this.justPressedActions.clear();
    }
    reset() {
        this.pressedActions.clear();
        this.justPressedActions.clear();
    }
}
