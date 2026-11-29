// vitest is not a dependency of this project, so this suite lives in
// scripts/budget.test.mjs and runs with node:test via `npm test`.
//
// (Previously this file imported "vitest", which made `next build`'s TypeScript
// pass fail with TS2307. Nothing imports this path.)
export {};
