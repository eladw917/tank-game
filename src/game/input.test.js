import { describe, expect, test } from "vitest";
import { InputState, defaultBindings, keyToAction } from "./input";
const keyEvent = (code) => ({ code, preventDefault: () => { } });
describe("input bindings", () => {
    test("maps codes to expected actions", () => {
        expect(keyToAction("ArrowUp", defaultBindings)).toBe("moveUp");
        expect(keyToAction("KeyA", defaultBindings)).toBe("turretLeft");
        expect(keyToAction("Tab", defaultBindings)).toBe("switchWeapon");
        expect(keyToAction("KeyZ", defaultBindings)).toBeNull();
    });
    test("tracks pressed and just-pressed actions", () => {
        const input = new InputState(defaultBindings);
        input.onKeyDown(keyEvent("Space"));
        expect(input.isPressed("fire")).toBe(true);
        expect(input.isJustPressed("fire")).toBe(true);
        input.clearJustPressed();
        expect(input.isJustPressed("fire")).toBe(false);
        expect(input.isPressed("fire")).toBe(true);
        input.onKeyUp(keyEvent("Space"));
        expect(input.isPressed("fire")).toBe(false);
    });
});
