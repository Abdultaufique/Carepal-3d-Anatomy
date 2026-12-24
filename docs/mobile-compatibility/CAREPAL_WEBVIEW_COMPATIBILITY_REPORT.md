# CarePal Android WebView Compatibility Report

## WebView & Edge-to-Edge Readiness
1. **Viewport & Safe-Area Insets (`index.html`, `src/index.css`)**
   - Added `viewport-fit=cover` to `<meta name="viewport" ... />` so Android WebView edge-to-edge system bar insets (`env(safe-area-inset-top)`, `env(safe-area-inset-bottom)`) are exposed to CSS.
   - Added `-webkit-text-size-adjust: 100%` and `overscroll-behavior-y: contain` to prevent unexpected font scaling and pull-to-refresh bounce conflicts inside Android WebView.
2. **System Bar & Fixed Navigation Clearance (`TopDisclaimerBar.tsx`, `BottomNav.tsx`, `VitalsDetailView.tsx`, `App.tsx`)**
   - Applied `pt-[env(safe-area-inset-top,0px)]` on sticky top headers and `pb-[env(safe-area-inset-bottom,0px)]` on the mobile bottom navigation bar.
   - Replaced `100vh`/`h-screen` with dynamic viewport height (`100dvh`/`h-dvh`) across `App.tsx`, `VitalsDetailView.tsx`, `BodyMeasurementsDashboard.tsx`, and `CasesPage.tsx` so soft keyboard open/close and WebView chrome resizing do not clip content.
3. **Touch & 3D WebGL Interaction (`src/index.css`, `src/scene/AnatomyCanvas.tsx`)**
   - Applied `touch-action: manipulation` globally to interactive controls (`button, a, input, select, textarea`) for responsive taps without double-tap zoom delay.
   - Applied `touch-none select-none overflow-hidden` on the `AnatomyCanvas` wrapper so OrbitControls drag/pinch gestures work smoothly inside Android WebView without triggering parent scroll.
   - `AnatomyCanvas` already clamps DPR by quality tier (`low: [1, 1]`, `med: [1, 1.5]`, `high: [1, 2]`) and uses local offline Draco decoders.
