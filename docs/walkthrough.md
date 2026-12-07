# FolioFind — 90-second walkthrough

**Demo admin:** `admin@example.com` / `admin123`  
**Demo reader:** `reader@foliofind.example` / `FolioFind123!`

Open the [shop](https://foliofind.furqankhan.dev) and the [admin dashboard](https://foliofind.furqankhan.dev/admin/dashboard) beforehand so the free-tier API is awake. If the dashboard shows an empty ledger after a long idle, sign out and sign in once.

| Time | What to show | What to say |
|---|---|---|
| 0:00–0:10 | Shop home | “Every listing is one physical copy, not a title with a stock count. That decision drives the rest of the system.” |
| 0:10–0:25 | Shop → a book | “Condition, edition, seller, and price belong to this copy. The reading room is a separate shelf, not a cart.” |
| 0:25–0:40 | Reserve / order | “Claiming a copy is a conditional status update. Only one request can move it from available to reserved; a retry with the same key returns the same order.” |
| 0:40–0:52 | Reading room / orders | “The reader keeps a shelf and can see the order lifecycle. Password reset revokes older sessions through the token version.” |
| 0:52–1:08 | Admin dashboard | “The admin ledger reads the same records: titles, categories, recent additions, and the category spread. No invented metrics.” |
| 1:08–1:22 | Manage books / upload | “The admin can add or edit a copy. The catalogue is copy-level, so the form carries condition and edition, not just a title.” |
| 1:22–1:30 | Close | “The hard part is one-copy inventory: two buyers, one copy, and a retry-safe claim.” |

## If asked for the hardest part

The claim/order split. The copy must be locked before the order exists, but the order insert can fail. The implementation releases the copy on a failed insert and runs a sweeper for expired pending reservations. On a replica set the two writes share a transaction; on standalone MongoDB they rely on the same conditional writes.
