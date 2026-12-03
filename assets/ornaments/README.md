# Ornament source images

Source images for non-light ornaments that hang from the garland. Not used by the app yet.

## Format

- PNG with real alpha, transparent background, 1774×887.
- Several variants in one row, one centered in each equal slot; single state (no off/on).
- Hanging from a loop at the top center.
- Neutral gray/silver parts are tinted in code with the palette; colored parts (gold, red, green) keep their color.
- Note: generated images contain near-invisible pixels (alpha < 30) with stray colors around the shapes. They do not show when composited correctly; do not "clean" them.

## Files

| File | Variants (left to right) | Status |
|---|---|---|
| `baubles.png` | Zigzag band · two bands with dots · snowflake band · diamond lattice | Candidate |
| `bells.png` | Bell with engraved band and bow · bell with holly · double bell with bow | Candidate |
| `candy-canes.png` | Red/white · red/green/white · red/white with green bow | Candidate; fixed colors. Hook top is off-center: anchor per item |
| `gingerbread.png` | Gingerbread man · girl with bow · man with scarf | Candidate; fixed colors |
| `mistletoe-v1.png` | Red bow · gold bow · with holly | Rejected: the bow dominates, leaves flat, reads as a red blob when small |
| `holly.png` | Red ribbon and bow · gold ribbon · candy-stripe ribbon and bow | Candidate; fixed colors. Came out of the 2nd mistletoe prompt as holly |
| `trees.png` | Baubles and gold star · snowy · gold tinsel and red star | Candidate; fixed colors. Tinsel edges are soft on purpose |
| `snowflakes.png` | V branches · ball tips · faceted star with hexagon · double branches with center gem | Candidate; neutral white, tintable |
| `tio.png` | Checked blanket · snowy green blanket · sleepy with holly | Candidate; fixed colors. Faces right (mirror when needed) |
| `caganer.png` | Classic · shepherd with newspaper · Santa | Candidate; fixed colors. Taller than the rest (loop top at y=62, ~785 px): scale down when cropping |
