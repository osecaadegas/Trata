# Automatic form drafts

Listing, vacancy and CRM forms keep unfinished input in this browser, scoped to the signed-in account, form and edited record. New forms opened from different lead/property contexts keep separate drafts. Returning to a window or reopening the form restores the input; refreshing the page also restores it when the form is reopened.

- Text, selects, checkboxes and listing wizard progress use localStorage.
- Selected listing photos use IndexedDB. Filenames, MIME types and modification dates are preserved; temporary preview URLs are not stored.
- Drafts expire after seven days. They are local to the current browser and website origin, and are not submitted to Supabase until the user saves the form.
- Closing or cancelling a form keeps its draft. Use **Descartar rascunho** to start over.
- A successful database save clears its draft; a failed save keeps the input and photos. Saving a listing as a server-side draft also counts as a successful save.
- If browser storage is blocked or full, the form keeps its current in-memory input and shows that draft storage is unavailable. While photos are being saved locally, the form warns before a page unload.
- Refreshing authentication for the same account preserves its existing role while the server refresh is in progress, preventing staff forms from unmounting on a window focus. A different account starts without privileged UI until its database role is loaded; backend RLS remains authoritative.

Implementation: `src/lib/form-drafts.mjs`, `src/hooks/useFormDraft.js`, `src/components/FormDraftNotice.jsx`.

Regression tests use isolated storage, IndexedDB and mocked Supabase/network calls. They check account/form separation, expiry, blocked storage, photo restoration and write/delete ordering, real form unmount/remount behavior, failed versus successful saves, explicit discard and session-refresh preservation. No test creates records in the production database.

Run `npm test` and `npm run build` before publishing.
