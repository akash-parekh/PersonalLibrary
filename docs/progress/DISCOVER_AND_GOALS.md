# Discover and annual reading goals

Implemented and verified locally on 2026-12-18. The owner chose Want to Read
first for a new account, followed by other unread titles and optional search.
The owner chose one annual target counting active Read books with finish dates
in the year, excluding archived books.

## Discover

Discover ranks the signed-in account’s active Want to Read and Untracked books.
Reading, On Hold, Did Not Finish and completed titles stay out of the suggestions.
An empty library offers catalogue search and manual addition. No starter books
are created. The first five picks include explanations, with more available on demand.

The following implementation choices make DEC-13 reproducible.

- Personalization starts with one active Read book containing a genre, author
  or series. Ratings below three stars exclude that book from preference matching.
  Unrated completed books can contribute. Without usable history the list puts
  Want to Read first, then sorts by title.
- A matching genre contributes 30 points, an author 25 and a series 20. Names
  are trimmed and matched case-insensitively. Genre and author lists split on
  commas or semicolons. Each category contributes at most once.
- A community rating contributes up to 15 points on a five-star scale. Rating
  count measures popularity on a logarithmic scale capped at five points near
  100,000 ratings. Edition recency starts at five points in the current year
  and falls by half a point per year to zero after ten years. Missing signals
  contribute nothing. Want to Read breaks score ties, followed by title and ID.

Ranking happens in the browser. Only an explicit search sends the query to the
lookup function. Results retain provider order and the review step. Applying an
edition opens an Add Book draft, with confirmation for changes to an existing
draft. Save to commit. The reviewed snapshot can retain publication date,
community rating and rating count separately from personal ratings. Existing
books can gain these signals through reviewed refresh. There is no background
catalogue enrichment. Previously selected provider covers still load online.

## Home

Use **Set reading goal** to set a positive whole number for the device’s current
calendar year. Home shows progress and lets you edit or remove the target.
**Review progress** lists qualifying books and links to undated Read records.
Each active Read book counts once when its finish date is between January 1
and today, inclusive. Ownership does not affect progress. Archiving subtracts
a qualifying book and restoring it adds it back. A new year starts without a
target. Historical targets are retained. The app tracks a single finish date
per book, so multiple reads of one title do not create extra completions.

Migration `20261218000200_reading_goals.sql` stores only the target per account
and year under owner-only row policies. The count is recalculated from books.
Targets sync with the private offline snapshot and are excluded from book
exports. Offline browsing supports suggestions and goal progress. Changing
targets and searching the catalogue require a connection.

## Evidence

- 35 application tests passed across domain, provider mapping, metadata review,
  portability, ranking and calendar rules. Four function tests, 49 database
  assertions, SQL lint and the HTTP regression suite passed. HTTP tests cover
  owner isolation, anonymous denial, invalid targets and uniqueness by year.
- Local production Chrome checks covered cold start, personalized ordering,
  explanations, a live Hardcover ISBN request, reviewed addition, restoration
  of saved community signals, goal creation, editing, removal, archive and
  restore. The request contained only the explicit sample query. Representative
  Home and Discover states passed axe checks at mobile and desktop widths.
- The offline suite checked cached suggestions, disabled search, read-only
  progress and isolation from another account. Temporary accounts were removed.
- Hosted deployment, physical Android and spoken screen-reader acceptance remain
  open. The Vite main chunk size warning remains.
