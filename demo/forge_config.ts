// Tuning knobs of the shard forge (demo). When the forge moves into the app
// these belong in src/core/reward_config.ts.

// Flame Shards added to the wallet by every completed focus session
// (rare 60 ≈ 20 sessions, epic 150 ≈ 50, legendary 400 ≈ 130; duplicates speed it up)
export const FORGE_SHARDS_PER_SESSION = 3;

// How long the forge button must be held, and how many hammer strikes land meanwhile
export const FORGE_HOLD_MS = 1500;
export const FORGE_STRIKES = 3;

// Lit segments in the progress bar (each one is a tenth of the item's cost)
export const FORGE_SEGMENTS = 10;

// Size of the item picture on the forge card and on the "forged" screen (px)
export const FORGE_ART_SIZE = 76;
export const FORGE_REVEAL_ART_SIZE = 150;

// Flame tier used to paint flame items in the demo
export const FORGE_TIER_INDEX = 3;
