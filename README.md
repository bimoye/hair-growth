# Follicle: how hair grows

Live: https://follicle-hair.vercel.app

A one-page educational site about hair, for all 12 types from 1A to 4C. The background is an interactive 3D field of hair (Three.js, one instanced mesh with spring physics in a custom shader). Pick a type from the dock, the chart or the ⌘K search and a short loading screen draws that type's strand while the field is rebuilt behind it; the hair, the colours and the facts all change. `?type=4c` in the address opens on a type.

Covers the 12 types, care for each family, the growth cycle, growth rate, common hair loss and myths. Every claim is cited on the page. Facts are written per family (1 to 4), because no good study separates them by letter.

`src/types.js` is the single source: each type's strand shape, hue and words. `src/hairshape.js` turns a shape into 3D, and `vite.config.js` writes the starting type into the page at build time.

**Educational only, not medical advice.**

## Run

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # static output in dist/
```

## Notes

- Smooth scrolling with Lenis; eased transitions on `transform` and `opacity` only.
- Reduced-motion handling is switched off on purpose (every effect always runs); one flag in `src/main.js` restores it.
- The field renders only while on screen, caps pixel ratio, and uses fewer strands on phones.
- Three.js loads after the page text, so the words never wait on WebGL. Without WebGL the panel keeps its dark blue ground.
