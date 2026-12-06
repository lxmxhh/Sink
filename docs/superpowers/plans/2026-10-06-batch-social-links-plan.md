# Batch Social Links Implementation Plan

1. Add a shared candidate builder using existing URL and slug schemas. Test mapping, encoding, query preservation, fallback, and validation.
2. Add a sequential batch composable with submission locking, per-row outcomes, and failed-only retry. Test partial failure and lost-response conflict behavior.
3. Add a dedicated responsive modal, TanStack form, and individual-copy component. Preserve drafts and results across modal reopen within the page session.
4. Add the toolbar entry and synchronized locale messages. Reuse existing stores to notify successful creations.
5. Install the pinned toolchain dependencies, run focused tests, locale checks, lint, types, and build. Verify the actual local dashboard in the browser, including responsive and failure states.
6. Compare the selected centered-dialog reference with local screenshots and record design QA. Stop before push or production deployment.
