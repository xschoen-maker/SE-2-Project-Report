# Warehouse quality attributes

Accepted design targets for the course project. These are planned verification bars, not claims that the application has been implemented or benchmarked.

| Attribute | Target | Approach | Verification | Status |
|---|---|---|---|---|
| Security | All protected routes reject unauthorized roles and other customers | [ADR-0008](../adr/0008-secure-sessions-and-customer-privacy.md), per-route role/scope tables | Signed out, forbidden role, and two-customer direct API tests | Accepted |
| Reliability | Zero partial or duplicate stock writes | [ADR-0003](../adr/0003-post-stock-changes-in-transactions.md) | Inject each documented failure and replay operation references | Accepted |
| Data integrity | Nonnegative balances, unique references, exact two-decimal prices | [ADR-0007](../adr/0007-mysql-and-sequelize-persistence.md) | Concurrency, duplicate and rounding examples | Accepted |
| Performance | 95% of list/search/scan requests under 2 seconds on local course setup with 10 concurrent users and 10000 item/location records | Indexed SKU, barcode, order and location queries | Time 100 requests per operation; report measured environment and results | Accepted minimal |
| Usability | Complete one receiving/put-away/pick flow after 30 minutes of walkthrough | One direction, labeled scan field, quantity defaults, explicit confirmation | Observe a new user completing the sample task | Accepted minimal |
| Accessibility | Primary workflows usable by keyboard at 360 px without horizontal page scrolling | Labeled controls, visible focus, status text, table overflow within pane | Keyboard and phone-width check for each floor screen | Accepted minimal |
| Compatibility | Keyboard-wedge scanner sends UPC text and Enter correctly | Browser text input, manual fallback, preserve leading zeros | Scan item, case, location and invalid code in current Chrome | Accepted minimal |
| Recoverability | Restore yesterday's completed backup to a clean local database within 30 minutes | Daily database backup and documented restore procedure | Restore a sample backup and compare order/movement counts | Accepted minimal |
| Auditability | Every stock correction, partial approval and order send stores account, time and reason where required | Append-only movement and approval history | Inspect before/after and actor for sample transactions | Accepted |
| Maintainability | Each requirement has acceptance evidence and one owning feature | Feature specs plus shared API contract | Review ownership, links and acceptance scenarios before implementation | Accepted |

Daily backup design allows up to 24 hours of data loss following loss of the database host. High availability, offline synchronization and multi-region hosting are outside the course design.
