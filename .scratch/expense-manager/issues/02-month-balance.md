# Month balance semantics

Type: grilling
Status: resolved
Blocked by: —

## Question

What does a Month's number actually mean?

- Does each Month stand alone (Month net = in − out for that Month only), or does the month list show a **running balance** accumulated across all earlier Months?
- Can the user set an **opening balance** — cash on hand on the day they start using the app — and does it carry forward?
- Can a Month be **empty but still shown**? Can a Month be **hidden or closed** once you've reviewed it?
- What is on each month row: give total, get total, month net? And what is the default sort — newest first?
- Does the analysis view need the running balance at all, or is it month-scoped only?

## Answer

Resolved 2026-12-08.

- Each Month **stands alone**: Month net = get − give for that Month only. There is **no running or cumulative balance anywhere in v1** — and since the analysis view is category-only, there is nowhere it could live.
- **No opening balance** in v1.
- A Month appears in the list only once it has an Entry. **No hiding, no closing.**
- Each row is identified by its **month name** ("December 2026"), with give total, get total and net beneath it. Sort: **newest first**.
  - Assumption recorded: "month name" was read as *the row's title, totals beneath*. If name-only was meant, correct this line.
