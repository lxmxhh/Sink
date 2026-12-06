# Batch Social Links

## Approved direction

Use the first displayed mockup: a centered dialog opened by a Batch Generate button beside Create Link. Reference: the generated design mockup (first displayed option), kept outside the repository.

Preserve the current Sink dashboard shell and design system, not the older background in the mockup. Use ResponsiveModal: centered desktop dialog and mobile drawer. Support dark mode, keyboard focus, and vertically scrollable results without horizontal scrolling.

## Workflow

1. Enter an HTTP(S) article URL, required base slug, and optional campaign. An empty campaign uses the base slug.
2. Select one or more platforms. X, Facebook, Instagram, and LinkedIn start selected; exclude WeChat.
3. Preview the slugs and destination URLs before creating. Unsaved preview short links cannot be copied.
4. Create the selected links and show per-platform progress and results.
5. Copy successful short links individually, with independent temporary copied feedback. Never add Copy All.
6. Finish or retry failed rows only. Start a new group to change the submitted inputs.

## URL rules

| Platform  | Suffix | utm_source |
| --------- | ------ | ---------- |
| X         | -x     | x          |
| Facebook  | -fb    | facebook   |
| Instagram | -ig    | instagram  |
| LinkedIn  | -li    | linkedin   |

Set `utm_medium=social` and `utm_campaign` to the trimmed campaign or base slug. Replace existing values of these three managed UTM keys. Preserve unrelated query parameters, `utm_term`, `utm_content`, and fragments. Use URL-aware parsing and encoding.

Validate the final destination URL and each suffixed slug against existing link contracts. Reject empty base slugs, invalid final slugs, oversized URLs, non-HTTP(S) article URLs, and empty platform selections before mutations. Build short URLs using the configured/current short-link origin; production therefore uses `go.esportspulse.com`.

## Implementation boundaries

- A dedicated BatchModal owns opening and closing; a dedicated BatchForm owns fields, previews, results, and copy controls. Prefer TanStack form and existing shared components.
- A small testable utility builds candidate links from the submitted snapshot.
- Use `useAPI()` and the existing authenticated `POST /api/link/create`. Create sequentially with at most four requests. Do not add upsert, direct KV writes, bindings, or migrations.
- Lock submissions and inputs during execution. Retry uses the same frozen input snapshot.
- Refresh the existing link list when any creation succeeds, including partial success.
- Add messages under the links locale domain; keep all locale keys and placeholders aligned.

## Failure behavior

- A 409 marks a slug conflict. Never overwrite an existing link or silently choose another slug.
- Keep other errors visible per row. Successful rows remain individually copyable despite other failures.
- Retry only failed rows, never successful rows. A lost response followed by a 409 remains an unresolved conflict, not a claimed success; inspect the normal link list instead of overwriting.
- Prevent dismissal while requests are running. Preserve results on close/reopen during the current page session, without persistence across reloads.
- Clipboard failure shows an error and leaves the URL selectable for manual copying.

## Verification and release

Tests cover platform mapping, query and fragment preservation, UTM replacement and encoding, campaign fallback, validation, selective retry, and submission locking. Check locale parity, lint, and types. Browser verification covers desktop, mobile, keyboard, dark mode, loading, conflicts, partial success, and individual copying. Test links use local storage only.

Stop at the verified local implementation. Production deployment or a push that automatically deploys requires separate release approval. No account, DNS, secret, or unrelated changes are included.

## Acceptance

- Recognizable centered-dialog hierarchy matching the selected mockup and current Sink components.
- Four distinct platform suffixes and UTM destinations from one article URL.
- Individual copy enabled only for successfully saved short links; no bulk copy.
- Existing links untouched; failed rows retry without duplicating successes.
- Accessible mobile, keyboard, and dark-mode flows with understandable validation and errors.
- No production mutation before release approval.
