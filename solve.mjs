// Standalone demo / CLI for the layered two-phase Rubik's Cube solver.
//
//   node solve.mjs                          solve the built-in demo scramble
//   node solve.mjs "R U' F2 D L2 ..."       solve your own scramble (move notation)
//   node solve.mjs <54-char facelet string> solve a cube given as facelets (U,R,F,D,L,B x 9)
//
// Strategy (see README.md): first secure a two-phase solution of at most 22
// moves, then spend a fixed, deterministic node budget trying to shorten it
// target by target (21, 20, 19, 18 moves), keeping the shortest solution
// found. The budget is counted in search nodes, never in wall-clock time, so
// repeated runs print identical results. Every printed solution is verified
// by applying it to the scrambled cube before it is reported.

import { Cube, moveName, parseMoves } from './cube.mjs';
import { initTables, solve } from './twophase.mjs';

const DEMO_SCRAMBLE = "F2 R' D U2 B L' F U R2 D' B2 L F' U2 R D B";

function cubeFromArg(arg) {
  if (!arg) {
    const cube = new Cube().apply(parseMoves(DEMO_SCRAMBLE));
    return { cube, label: `demo scramble: ${DEMO_SCRAMBLE}` };
  }
  if (/^[URFDLB]{54}$/.test(arg)) {
    const cube = Cube.fromFacelets(arg);
    if (cube === null) throw new Error('that facelet string does not name a reachable cube');
    return { cube, label: `facelets: ${arg}` };
  }
  const moves = parseMoves(arg);
  if (moves === null || moves.length === 0) {
    throw new Error('expected a scramble in move notation (e.g. "R U\' F2") or a 54-char facelet string');
  }
  return { cube: new Cube().apply(moves), label: `scramble: ${arg}` };
}

function solveShortest(cube) {
  // Pass 1: a baseline-style solution (first solution, at most 22 moves).
  let best = solve(cube, { maxLength: 22, first: true });
  if (!best || !best.moves) throw new Error('no solution found within 22 moves');
  // Pass 2: shorten, target by target, under one deterministic node budget.
  let budget = 60_000_000;
  for (const target of [21, 20, 19, 18]) {
    if (best.moves.length <= target || budget <= 0) continue;
    const attempt = solve(cube, { maxLength: target, nodes: budget });
    if (attempt) {
      budget -= attempt.nodes ?? 0;
      if (attempt.moves && attempt.moves.length < best.moves.length) best = attempt;
    }
  }
  return best;
}

const { cube, label } = cubeFromArg(process.argv[2]);
console.log(label);
initTables();
const { moves } = solveShortest(cube);

const check = cube.clone().apply(moves);
console.log(`solution (${moves.length} moves): ${moves.map(moveName).join(' ')}`);
console.log(`verified: ${check.isSolved() ? 'applying the solution solves the cube' : 'VERIFICATION FAILED'}`);
if (!check.isSolved()) process.exit(1);
