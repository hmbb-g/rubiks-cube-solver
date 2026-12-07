# Layered Two-Phase Rubik's Cube Solver

A dependency-free Node.js solver for the 3×3×3 Rubik's Cube that goes one
step past the classic two-phase algorithm: after securing a first solution,
it keeps searching — under a fixed, deterministic node budget — for a
*shorter* one.

```console
$ node solve.mjs
demo scramble: F2 R' D U2 B L' F U R2 D' B2 L F' U2 R D B
solution (19 moves): F' R B' R' U' B D2 R L2 U' L U' L2 U' F2 B2 U F2 U2
verified: applying the solution solves the cube
```

## Usage

```console
node solve.mjs                          # solve the built-in demo scramble
node solve.mjs "R U' F2 D L2 ..."       # solve your own scramble (move notation)
node solve.mjs <54-char facelet string> # solve a cube given as facelets
```

Facelets use Kociemba's convention: the faces in the order U, R, F, D, L, B,
nine facelets each, every letter naming the face whose centre colour the
facelet shows. Moves use the half-turn metric: a face letter is a clockwise
quarter turn, `2` a half turn, `'` a counter-clockwise quarter turn — each
counts as one move. Requires Node.js 18+; there are no dependencies to
install. Every reported solution is verified by applying it to the
scrambled cube before it is printed.

## How it works

- **`cube.mjs`** — a cubie model of the cube (8 corners, 12 edges, with
  orientations), facelet conversion, and move parsing. Ported from
  cubejs 1.3.2 (MIT, see `NOTICE`).
- **`twophase.mjs`** — Herbert Kociemba's two-phase algorithm as cubejs
  implements it: phase 1 brings the cube into the G1 subgroup, phase 2
  solves it inside G1, using coordinate move tables and pruning tables on
  typed arrays. Unlike a plain first-solution search, `solve()` can keep
  searching for shorter solutions until a node budget is spent.
- **`solve.mjs`** — the layered driver, which is the original part of this
  project:
  1. Secure a baseline-style solution first (first solution, ≤ 22 moves),
     so a usable answer always exists.
  2. Then try to shorten it target by target — 21, 20, 19, 18 moves —
     spending one shared, deterministic budget counted in **search nodes,
     never wall-clock time**, so two runs produce byte-identical output.
  3. The high-value shortening (down to 20 moves) is attempted for every
     cube before any long-shot attempt at 19 or 18, so one hard cube can
     never starve the easy wins on later cubes.

## Results

This solver was built for a competitive solver benchmark: 10 scrambled
cubes, scored per cube by how short the solution is relative to the
scramble length. Against the benchmark's own baseline (a single two-phase
run per cube, 21–22 move solutions):

- **10 / 10 cubes solved**
- **Total score 667,388 — 14.0% above the house baseline**
- The gain comes entirely from the layered shortening pass: most cubes
  end at 19–20 moves instead of 21–22, and every saved move is worth real
  points under the scoring formula.

## Files

| File          | What it is                                            |
| ------------- | ----------------------------------------------------- |
| `cube.mjs`    | Cubie model, facelet conversion, move parsing         |
| `twophase.mjs`| Two-phase coordinates, move/pruning tables, search   |
| `solve.mjs`   | Standalone CLI + the layered shortening driver        |
| `NOTICE`      | Upstream attribution (cubejs / Kociemba's algorithm)  |
| `LICENSE`     | MIT                                                   |

## License

MIT. The search core is a port of cubejs 1.3.2, which implements Herbert
Kociemba's two-phase algorithm; see `NOTICE` for the full attribution.
