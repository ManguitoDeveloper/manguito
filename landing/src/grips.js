import * as THREE from "three";

// Where his hands go around things, as if he used his right hand and seen from what his arms hang on (things.js). Every hand here is for armTo (arms.js).
const V = (...a) => new THREE.Vector3(...a), X = V(1, 0, 0), PAD = 0.055, CROOK = [0.032, 0.074]; // PAD: half of how thick his fingers are. CROOK: where a pencil lies between his fingers and his thumb
/** A flat thing in the air. tilt: 0 stands up. back: he looks at it, and not you. deep: from its middle to its face. */
export const sheetAt = (at, tilt, back, roll = 0, deep = 0.012) => { const turn = [tilt, back ? Math.PI : 0, roll], q = new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn)); return { at, turn, deep, face: V(0, 0, 1).applyQuaternion(q), up: V(0, 1, 0).applyQuaternion(q) }; };
const hand = (middle, looks, points, { elbow, from, big = 1.15, back = 0.09 }) => { const way = points.clone().addScaledVector(looks, -points.dot(looks)).normalize(); return { at: middle.addScaledVector(way, -back).toArray(), along: way.toArray(), thumb: way.clone().cross(looks).toArray(), elbow, from, big }; };
/** His palm flat behind a sheet. x, y: where on it. points: where his fingers go, across it and up it. off: how far behind its middle. */
export const behind = (s, [x, y], [across, up], off, arm) => [hand(V(...s.at).addScaledVector(X, x).addScaledVector(s.up, y).addScaledVector(s.face, -PAD - off), s.face, V(across, 0, 0).addScaledVector(s.up, up), arm)];
/** The pencil between his fingers and his thumb. tip: where it touches. stands: where its other end goes. points: about where his fingers go. */
const pencil = (tip, stands, points, elbow, from) => {
  const big = 1.15, looks = stands.clone().negate(), way = points.clone().addScaledVector(looks, -points.dot(looks)).normalize(), thumb = way.clone().cross(looks), middle = tip.clone().addScaledVector(stands, 0.085), e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), stands));
  return { arm: [{ at: middle.clone().addScaledVector(way, -CROOK[0] * big).addScaledVector(thumb, -CROOK[1] * big).toArray(), along: way.toArray(), thumb: thumb.toArray(), elbow, from, big }], fingers: [0, 0, 1, 0], things: { Pencil: { at: middle.toArray(), turn: [e.x, e.y, e.z] } } };
};
/** He writes at x, y of a sheet. */
export const writing = (s, [x, y], from) => pencil(V(...s.at).addScaledVector(X, x).addScaledVector(s.up, y).addScaledVector(s.face, s.deep), s.face.clone().addScaledVector(X, -1.0).addScaledVector(s.up, 0.35).normalize(), V(0.9, -0.2, 0.35), [-1, 0.1, 0.2], from);
/** He has it beside him, not writing. */
export const resting = () => pencil(V(-0.5, 0.2, 0.36), V(-0.3, 0.95, 0.12).normalize(), V(0.35, 0, 0.94), [-1, -0.5, 0], [-0.335, 0.2, 0.1]);
