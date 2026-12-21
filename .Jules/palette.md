## 2026-03-27 - [Interactive Checklist Accessibility]
**Learning:** Using aria-live='polite' for dynamic content updates helps screen reader users track form progress natively.
**Action:** Apply aria-live regions whenever converting static lists to interactive progress-based widgets.

## 2026-12-13 - [Lateral Hovercard Placement & Stable Toggle Labels]
**Learning:** Positioning spatial correlation hovercards above or below tall thumbnail cards clamps them onto the hovered media on mid-height viewports, obscuring the subject being inspected; lateral inline placement (`rect.right + 10` / `rect.left - cardW - 10`) preserves both the photo and its spatial mini-map radar simultaneously, while roving-tabindex toolbars with stable toggle labels (`aria-pressed` without mutating label text) keep screen reader and keyboard navigation predictable.
**Action:** Anchor media-preview hovercards laterally first with viewport clamping and expose an identical keyboard focus/click path on an explicit correlation trigger button.

## 2026-12-16 - [Two-thumb navigation in immersive scenes]
**Learning:** Touch movement must belong to each pointer independently: releasing one thumb must preserve the other input, while focus loss and cancellation must stop motion. Fullscreen scenes also need visible, keyboard-accessible exit and inspection controls when toolbars are collapsed.
**Action:** Combine held directional inputs, reset on interruption, and keep fullscreen, mode switching, and object inspection available above the canvas with optional settings and safe-area spacing.

## 2026-12-16 - [Seasonal sky orientation and compact scene options]
**Learning:** A moving sun can leave the camera's field of view, so a visual sky alone does not explain seasonal changes. Separate floating destination and environment panels also compete for the same mobile space.
**Action:** Pair the sky with a polite altitude/direction and sunrise/sunset readout plus a keyboard-accessible “Olhar para o sol” action. Put environment and destination controls in one bounded, scrollable drawer, closed by default and dismissible before fullscreen. Explicitly preserve its opaque background against the site’s global dark-mode div reset so sky colors cannot reduce text contrast.

## 2026-12-16 - [Geometry and photo markers express different visibility choices]
**Learning:** Hiding construction photo categories must not remove the buildings that orient a first-person walk. Likewise, substituting a nearby structure's photo for an unassociated object creates a misleading spatial correlation.
**Action:** Keep default 3D building geometry visible independently of construction/workshop photo markers, and announce missing reference associations instead of opening an unrelated photograph.

## 2026-12-17 - [Mobile growth calendar and measured dimensions]
**Learning:** A backdrop filter on a horizontally scrolling toolbar can confine its fixed calendar to the toolbar’s height. Keyboard focus can reach the year slider while the associated growth readout remains invisible.
**Action:** Remove the mobile toolbar filter, keep the calendar’s own opaque background and verify the open panel at phone width. Mark each recorded dimension separately so a projected crown beside a measured height stays identifiable.

## 2026-12-17 - [Touch targets for moving wildlife]
**Learning:** A moving animal can leave its label or the original observation point between touch-down and release. A camera aimed at the saved pin can show empty ground.
**Action:** Project the body and label independently, capture the target on touch-down and cancel on drag. Aim at the current position for inspection, keep the original inventory pin, and let people pause movement without losing camera controls.

## 2026-12-18 - [First-person labels through walls]
**Learning:** A projected inventory pin can sit behind a solid wall and still win the nearest-target calculation. In the Ateliê this covered the bench with garden labels and directed the keyboard shortcut to an outdoor item.
**Action:** Filter obscured candidates before drawing labels and choosing the inspection target. Preserve explicit selections and check each viewpoint in portrait orientation with the touch controls visible.

## 2026-12-19 - [Observing small moving subjects]
**Learning:** A touch target large enough to select a real-size insect can also cover it. In portrait mode a shared selection can add two rows above the observation.
**Action:** Keep the hit area separate from the body and remove markers when magnifying. Anchor the live name, zoom and pause status beneath the wrapping toolbar. Preserve the walking viewpoint when releasing the subject.

## 2026-12-20 - [Inspection at the scale of a flower]
**Learning:** A photo pin can be several metres from the branch that carries its flower. A selection disc under a small plant can hide the very specimen the visitor came to see.
**Action:** Aim at the rendered bloom or fruit from a clear approach. Keep the selection disc in the overview and give the walk a single nearby photo card. Use a scale bar when comparing models with photographs.

## 2026-12-20 - [Inspecting the lote inventory by keyboard]
**Learning:** A list of hundreds of specimens can put hundreds of Tab stops between search and the 3D controls. Automatic rotation can also move a detail away while someone is trying to inspect it.
**Action:** Keep one list item in the Tab sequence, use arrow keys to change items, and pause rotation as soon as the visitor manipulates the model. Start with a still view when reduced motion is enabled.

## 2026-12-21 - [Keeping plant growth visible at different scales]
**Learning:** Fitting every month to the same viewport hides growth. Framing every month around a mature tree reduces a seedling to a few pixels on a phone.
**Action:** Let the camera pull back gradually, keep a metric scale bar in view and offer a fixed scale for comparisons. Distinguish modeled values from field measurements and announce changes when playback pauses.
