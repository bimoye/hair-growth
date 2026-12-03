# Follicle: how hair grows

Live: https://follicle-hair.vercel.app

A one-page educational site about hair growth. The centrepiece is an interactive 3D field of thick, stubby blue follicles (Three.js, one instanced mesh with spring physics in a custom shader). The field is the background of the whole page: follicles near the pointer bend away and glow, then settle back, a slow wave rolls across them, and the camera glides forward as you scroll. A ⌘K search in the nav finds any fact on the page.

Covers the growth cycle (anagen, catagen, telogen, exogen), growth rate, what affects growth, common types of hair loss, and myths versus facts. Every claim is cited to the AAFP, the American Academy of Dermatology, DermNet, Cleveland Clinic or a peer-reviewed paper, listed on the page.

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
- The field renders only while on screen, caps pixel ratio, and uses fewer follicles on phones.
- Three.js loads after the page text, so the words never wait on WebGL. Without WebGL the panel keeps its dark blue ground.
