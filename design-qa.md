# Batch Social Links Design QA

## Evidence

- Source visual truth: the generated design mockup (first selected option); kept outside the repository.
- Implementation: `/dashboard/links` on the local dev server (`pnpm dev`, port 7465).
- Desktop screenshot: `batch-desktop.jpg`.
- Full-view comparison: `batch-comparison.png`, source on the left and implementation on the right.
- Focused modal comparison: `batch-focused-comparison.png`. Both modal crops are shown together at original density; text, fields, platform controls, and result actions are readable.
- Additional captures: `batch-mobile.jpg`, `batch-tablet.jpg`, `batch-dark.jpg`, and `batch-partial.jpg` in the same screenshot set. Screenshots are QA evidence kept outside the repository and are not committed.

Source pixels: 1487 x 1058. Desktop CSS viewport and screenshot: 1440 x 1024 at 1x density. Full-view comparison letterboxes each capture into 720 x 512 rather than stretching it. Focused crops are 761 x 876 and 768 x 870, padded to equal 768 x 876 panels without stretching. State: four successful links, X destination expanded, Facebook individually copied, light theme. Sample slugs and the local origin differ intentionally from the production mockup.

## Findings and comparison history

1. Initial 700 x 804 inspection found [P2] platform labels overflowing in a four-column tablet layout. Fixed by using two columns below the desktop breakpoint, widening the small-desktop modal, and composing the existing selectable FieldLabel pattern. Post-fix tablet inspection found no document overflow and all four platform controls had equal client/scroll widths of 309px. The saved tablet capture records the corrected layout.
2. Initial dark-theme inspection found [P2] the downloaded black LinkedIn logo insufficiently visible. Fixed with dark-mode inversion on the existing SVG asset. The post-fix dark screenshot shows it clearly in both selectors and results.
3. Focused completed-state comparison found [P2] copied feedback lost its semantic success color under hover. Fixed the app-owned copy wrapper to preserve success text on hover and added live text for assistive technology. Post-fix DOM inspection returned `oklch(0.55 0.16 145)` and the focused comparison shows the green copied state.

No actionable P0/P1/P2 visual issues remain in the inspected feature states.

## Required fidelity surfaces

- Typography: existing IBM Plex Sans stack and shared field/button typography retained. Chinese labels, mixed Latin platform names, wrapped destination URLs, and result actions remain readable. Smaller headings than the generated mockup are an intentional integration with current shared primitives.
- Spacing/layout: centered desktop modal is 768px wide, with article input, paired slug/campaign fields, four platform selectors, divider, four result rows, and footer. Mobile is a scrollable drawer with a persistent footer and two-column platform selection. No horizontal overflow at 390px, 700px, or 1440px.
- Colors/tokens: existing light/dark surfaces and semantic success/error colors used. Submitted fields are disabled deliberately to freeze the snapshot and prevent accidental duplicate generation. Current shared pill-shaped controls and larger modal radius differ intentionally from the older mockup's primitive styling.
- Asset fidelity: real Simple Icons components for X, Facebook, and Instagram; the unmodified Font Awesome LinkedIn SVG retains its embedded license. No handcrafted logo approximations. Monochrome marks follow the current neutral interface rather than introducing a separate brand-color token system.
- Copy/content: article, slug, campaign, platform choice, preview, creation state, errors, individual copy, and completion match the approved workflow. No WeChat or Copy All exists. A New Group action and expandable per-row destinations support the approved functional specification.

## Interaction evidence

- Generated four links through the actual local create API backed by emulated D1/KV.
- Facebook clipboard contained its own short URL; mobile LinkedIn clipboard contained its own short URL. Only the clicked row changed to copied.
- Original query and fragment appeared in the stored destinations; each platform had the expected suffix and UTM source.
- Closed and reopened the dialog and changed viewport; completed results and input snapshot remained intact.
- A pre-existing X slug produced one conflict and three successes. Retrying kept the three successful results and did not overwrite the conflict.
- Invalid FTP article input displayed the HTTP(S) validation message and kept creation disabled.
- During creation, fields and dismissal actions were disabled. After completion, focus returned to the toolbar trigger. Keyboard Tab from Done stayed inside the dialog.
- Console inspected: one early development-startup Page Not Found error was recorded before the settled feature flow. No new batch component/runtime errors were observed during the successful, partial-conflict, copy, or responsive flows. Expected 409 responses are shown as row errors.

## Follow-up polish and test gaps

- English, Simplified Chinese, and Traditional Chinese feature text is supplied. Other locale files use English feature text while preserving key/placeholder parity; further translation is non-blocking polish.
- Browser permission denial for clipboard access was not forced; the explicit rejection path shows a manual-copy error and keeps URLs selectable.
- Full-project lint/type failures and build warnings are recorded separately in the validation report; visual QA does not claim those checks passed.
- Production-origin behavior and production storage remain untested until separate release approval.

## Implementation checklist

- [x] Preserve the selected centered-dialog hierarchy in current Sink components.
- [x] Correct tablet overflow, dark logo visibility, and copied-state color.
- [x] Verify real local creation, independent copying, partial failure, reopen, keyboard focus, and responsive states.
- [x] Compare both full-view and readable focused captures.
- [x] Keep the local preview available without production mutation.

final result: passed
