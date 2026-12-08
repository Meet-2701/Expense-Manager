# Delivery target: responsive web or PWA

Type: grilling
Status: resolved
Blocked by: —

## Question

Responsive web on phone and desktop is already assumed. The open question is delivery:

- Plain responsive web only, or an **installable PWA** (manifest, icon, add-to-home-screen, service worker)?
- If PWA: **offline Entry creation** in v1, or just installability?
- Any hard browser floor — does it need to work on an older Android WebView or an old iPhone?
- Should the app feel **app-like** on mobile (bottom tab bar, full-screen sheets) or **document-like** (scrolling page, stacked cards)?

## Answer

Resolved 2026-12-08.

- **Responsive web plus an installable PWA manifest** (icon, theme colour, add-to-home-screen). **No offline mode** in v1.
- Mobile is **app-like**: a bottom tab bar (Months · Add · Analysis), and the Entry form opens as a sheet.
- Browser floor: current iOS Safari and Chrome.
