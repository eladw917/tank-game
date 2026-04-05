export const EPSILON = 0.00001;
export const vec2 = (x = 0, y = 0) => ({ x, y });
export const clone = (v) => ({ x: v.x, y: v.y });
export const add = (a, b) => ({ x: a.x + b.x, y: a.y + b.y });
export const sub = (a, b) => ({ x: a.x - b.x, y: a.y - b.y });
export const scale = (v, amount) => ({ x: v.x * amount, y: v.y * amount });
export const lengthSq = (v) => v.x * v.x + v.y * v.y;
export const length = (v) => Math.sqrt(lengthSq(v));
export const normalize = (v) => {
    const len = length(v);
    if (len < EPSILON) {
        return vec2(0, 0);
    }
    return scale(v, 1 / len);
};
export const distanceSq = (a, b) => {
    const dx = a.x - b.x;
    const dy = a.y - b.y;
    return dx * dx + dy * dy;
};
export const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
export const clampPointToWorld = (point, radius, width, height) => ({
    x: clamp(point.x, radius, width - radius),
    y: clamp(point.y, radius, height - radius),
});
export const circleIntersectsCircle = (aPos, aRadius, bPos, bRadius) => {
    const r = aRadius + bRadius;
    return distanceSq(aPos, bPos) <= r * r;
};
export const circleIntersectsRect = (circlePos, circleRadius, building) => {
    const halfW = building.width / 2;
    const halfH = building.height / 2;
    const nearestX = clamp(circlePos.x, building.x - halfW, building.x + halfW);
    const nearestY = clamp(circlePos.y, building.y - halfH, building.y + halfH);
    const dx = circlePos.x - nearestX;
    const dy = circlePos.y - nearestY;
    return dx * dx + dy * dy <= circleRadius * circleRadius;
};
const orientation = (a, b, c) => {
    const value = (b.y - a.y) * (c.x - b.x) - (b.x - a.x) * (c.y - b.y);
    if (Math.abs(value) < EPSILON) {
        return 0;
    }
    return value > 0 ? 1 : 2;
};
const onSegment = (a, b, c) => b.x <= Math.max(a.x, c.x) + EPSILON &&
    b.x + EPSILON >= Math.min(a.x, c.x) &&
    b.y <= Math.max(a.y, c.y) + EPSILON &&
    b.y + EPSILON >= Math.min(a.y, c.y);
export const segmentsIntersect = (p1, q1, p2, q2) => {
    const o1 = orientation(p1, q1, p2);
    const o2 = orientation(p1, q1, q2);
    const o3 = orientation(p2, q2, p1);
    const o4 = orientation(p2, q2, q1);
    if (o1 !== o2 && o3 !== o4) {
        return true;
    }
    if (o1 === 0 && onSegment(p1, p2, q1)) {
        return true;
    }
    if (o2 === 0 && onSegment(p1, q2, q1)) {
        return true;
    }
    if (o3 === 0 && onSegment(p2, p1, q2)) {
        return true;
    }
    if (o4 === 0 && onSegment(p2, q1, q2)) {
        return true;
    }
    return false;
};
export const lineIntersectsBuilding = (start, end, building) => {
    const halfW = building.width / 2;
    const halfH = building.height / 2;
    const left = building.x - halfW;
    const right = building.x + halfW;
    const top = building.y + halfH;
    const bottom = building.y - halfH;
    const corners = [
        vec2(left, top),
        vec2(right, top),
        vec2(right, bottom),
        vec2(left, bottom),
    ];
    const edges = [
        [corners[0], corners[1]],
        [corners[1], corners[2]],
        [corners[2], corners[3]],
        [corners[3], corners[0]],
    ];
    for (const [a, b] of edges) {
        if (segmentsIntersect(start, end, a, b)) {
            return true;
        }
    }
    return (start.x > left &&
        start.x < right &&
        start.y > bottom &&
        start.y < top);
};
