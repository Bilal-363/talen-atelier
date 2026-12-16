# TALEN ATELIER — Contemporary Luxury & Tailoring Website

A static, zero-build-step 3D editorial clothing brand website built with the `P10 ATELIER` art-direction system, a procedural Three.js `FlowRibbons` canvas (`C14` horizontal pan → `C7` pull-back), responsive mobile-first design, garment lookbook & size selector, persistent `localStorage` Selection Drawer, and private studio appointment booking modal.

## Features

- **Zero Build Step:** Vanilla HTML, CSS, and ES modules (`Three.js 0.168.0` via importmap + Google Fonts `Plus Jakarta Sans` & `Instrument Serif`).
- **3-Tier Resilience:** Full WebGL2 `FlowRibbons` → adaptive FPS down-step (`thin()`) → `html.no-gl` CSS fallback & `prefers-reduced-motion` accessibility mode.
- **Interactive Capsule & Lookbook:** Split garment rail with section jump pills, category filtering, garment detail modal with shade swatches, size selector (`46/S`–`52/XL`) + live Size Guide measurements, persistent Selection Drawer, and Studio Fitting Request modal (`ATELIER_CONFIG.bookingEndpoint` ready).
- **Mobile Ready:** Full-width touch actions, `16px` inputs (prevents iOS zoom), `scroll-padding-top` header offset, and full-screen drawer navigation.

## Quick Customization

Edit `assets/js/catalog.js` (`ATELIER_CONFIG`, `SIZE_MEASUREMENTS`, `GARMENTS`, `CAPSULE_PANELS`) to plug in your own brand name, contact details, sizing measurements, garments, and optional form submission endpoint.

## Local Preview

```bash
python -m http.server 8765 --bind 127.0.0.1
```

## Deploy to Vercel

Import this repository into [Vercel](https://vercel.com/new) with **Framework Preset: Other** and leave the Build Command empty (static root deployment configured via `vercel.json`).
