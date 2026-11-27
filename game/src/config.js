// Gobble Getaway — tuning constants. One place for every number the world,
// the renderer and the shot stager share, so a pose staged for a screenshot
// is the same game a player gets.
export const VIEW_W = 1280;
export const VIEW_H = 720;
export const GROUND_Y = 620; // y of the ground line (turkey feet rest here)
export const TURKEY_X = 300; // fixed screen x of the turkey
export const TURKEY_W = 64;
export const TURKEY_H = 78;
export const TURKEY_SLIDE_H = 34;
export const PX_PER_M = 20; // 20 scrolled pixels = 1 metre of escape
export const GOAL_M = 1500; // distance that wins the game
export const GRAVITY = 2100; // px/s^2
export const JUMP_V = -1050; // px/s, apex ~262px, airtime 1.0 s: clears fence (96) and oven (110) with room at any speed
export const BASE_SPEED = 300; // px/s at the start line
export const MAX_SPEED = 560; // px/s at full sprint
export const SPEED_RAMP = 6; // +px/s per 10 m travelled
export const START_LIVES = 3;
export const FARMER_GAP_START = 260; // px behind the turkey
export const FARMER_GAP_HIT = 110; // px the farmer gains per hit
export const FARMER_GAP_RECOVER = 14; // px/s the gap re-opens while clean
export const INVULN_S = 1.2; // seconds of flashing safety after a hit
export const SLIDE_S = 0.45; // seconds a slide lasts
export const CORN_SCORE = 25;
export const FEATHER_SCORE = 100;
export const FEATHER_BURST_S = 1.5; // seconds of extra speed from a feather
export const SPAWN_X = 1420; // screen x where new hazards appear
export const START_BUTTON = { x: 490, y: 516, w: 300, h: 64 };
export const RESTART_BUTTON = { x: 490, y: 556, w: 300, h: 64 };
export const MUTE_BUTTON = { x: 1192, y: 16, w: 72, h: 36 };
