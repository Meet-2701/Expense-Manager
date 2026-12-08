# Analysis view scope

Type: grilling
Status: resolved
Blocked by: —

## Question

Exactly what does the analysis section show in v1?

- **Which charts**: 12-month spend trend, category breakdown (donut vs horizontal bar), give-vs-get, budget-vs-actual?
- **Time range**: fixed trailing 12 months, or pick a Month / a custom range?
- **Category taxonomy**: fixed presets plus custom, or freeform text? Can Categories be renamed or merged without orphaning old Entries?
- **Headline numbers** at the top of the view: this month's net, biggest category, average per day?
- Is **budgeting** (a monthly cap per Category) in v1, or explicitly later?
- What is the empty state when there is almost no data — hide the charts or show them at zero?

## Answer

Resolved 2026-12-08.

- **One chart: category breakdown.** The 12-month trend and give-vs-get charts were cut from v1.
- The breakdown is **per Month**: defaults to the current Month, with a month picker to look at another.
- **Categories**: seeded presets (Food, Transport, Bills, Rent, Shopping, Health, Fun, Other) plus the user's own. Stored as records, not a fixed enum, so renaming or merging never orphans old Entries.
- **Headline numbers** above the chart: this Month's net, total out, biggest Category, average spend per day.
- **No budgeting** in v1.
- **Empty state**: a prompt to add the first Entry, not an empty chart.
