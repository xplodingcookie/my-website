import * as THREE from "three";

export const FOV = 45;
/* Height of the flight line. The solid rests wherever the introduction leaves
   it room, and joins this line as the dive begins. */
export const SCENE_LIFT = 0.55;
const END_Z = -6.5;
const { lerp, smoothstep } = THREE.MathUtils;

/* The camera goes straight down the line with the scroll. */
export const cameraZ = (p: number, startZ: number) => lerp(startZ, END_Z, p);
export const cameraY = (p: number) => SCENE_LIFT * smoothstep(p, 0, 0.35);
