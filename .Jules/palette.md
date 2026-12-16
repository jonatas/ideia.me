## 2026-03-27 - [Interactive Checklist Accessibility]
**Learning:** Using aria-live='polite' for dynamic content updates helps screen reader users track form progress natively.
**Action:** Apply aria-live regions whenever converting static lists to interactive progress-based widgets.

## 2026-12-13 - [Lateral Hovercard Placement & Stable Toggle Labels]
**Learning:** Positioning spatial correlation hovercards above or below tall thumbnail cards clamps them onto the hovered media on mid-height viewports, obscuring the subject being inspected; lateral inline placement (`rect.right + 10` / `rect.left - cardW - 10`) preserves both the photo and its spatial mini-map radar simultaneously, while roving-tabindex toolbars with stable toggle labels (`aria-pressed` without mutating label text) keep screen reader and keyboard navigation predictable.
**Action:** Anchor media-preview hovercards laterally first with viewport clamping and expose an identical keyboard focus/click path on an explicit correlation trigger button.

## 2026-12-16 - [Two-thumb navigation in immersive scenes]
**Learning:** Touch movement must belong to each pointer independently: releasing one thumb must preserve the other input, while focus loss and cancellation must stop motion. Fullscreen scenes also need visible, keyboard-accessible exit and inspection controls when toolbars are collapsed.
**Action:** Combine held directional inputs, reset on interruption, and keep fullscreen, mode switching, and object inspection available above the canvas with optional settings and safe-area spacing.
