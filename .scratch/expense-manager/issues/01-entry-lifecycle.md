# Entry lifecycle and validation

Type: grilling
Status: resolved
Blocked by: —

## Question

What is an Entry's full lifecycle, and what is allowed?

- Can an Entry be **edited** after saving? **Deleted**? Is delete permanent, or soft-deleted with an undo window?
- Can an Entry be **back-dated** into a past Month freely? Is a **future** date allowed or clamped to today?
- **Receipts**: one file or several per Entry? Allowed types (JPG / PNG / PDF / HEIC) and a max size?
- What is **mandatory to save**: amount > 0, Direction, Category (on `give`), date — with note and receipt optional?
- **Money precision**: whole rupees only, or paise? The schema depends on this answer.
- Does an Entry need an audit trail (created/updated timestamps) or is last-write-wins enough for one user?

## Answer

Resolved 2026-12-08.

- **Edit** saved Entries. **Delete** is soft with a ~10-second undo, then permanently gone.
- **Dates**: back-dating is free, and **future dates are allowed** — the user overrode the clamp-to-today recommendation, so a future-dated Entry is valid.
- **No attachments in v1.** The receipt / file-upload feature was dropped entirely on 2026-12-08, so every receipt question above is moot.
- **Required to save**: amount > 0, Direction, date, and Category on `give`. Note is optional. Nothing else is mandatory.
- **Money**: entered in whole rupees, stored as integer **paise** (never floats).
- `createdAt` / `updatedAt` recorded. Last-write-wins is enough for one user; no full audit trail.
