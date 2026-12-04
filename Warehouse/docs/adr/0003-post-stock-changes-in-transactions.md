# ADR-0003: Post stock changes in transactions

**Status:** Accepted

**Date:** 2026-11-11

**Deciders:** Warehouse project team

## Context

A receipt, transfer, reservation or departure can affect several records. A repeated request or a partial update can leave counts wrong.

## Decision

Use one database transaction for each stock operation. Recheck availability while updating the related balances and reservations, and keep a unique operation reference for repeat-sensitive posts.

### Isolation and retry rules

Use MySQL InnoDB READ COMMITTED with explicit SELECT FOR UPDATE locks. Lock warehouse/item reorder settings, then stock balance rows in location/item ID order, then the affected order/receipt/shipment rows in ID order. All writers of those quantities use this order. Recheck stock and reservations after acquiring locks. New balance rows have a unique location/item/condition constraint.

One transaction includes balances, movement history, reservation changes, line totals, workflow status, and the saved operation result. Operation references are unique within operation type and warehouse; the saved request payload must match on replay. Same reference plus changed payload returns 409. An identical committed request returns the original result. The reference and all writes roll back together on failure.

For deadlock or a detected concurrent conflict, roll back the whole transaction and return 409. The client retains the input and reference, refreshes affected data, and offers Retry. A lost response is retried with that same reference. No partial writes or new automatic retries with different references are allowed.

### Required failure and concurrency checks

| Case | Exact expected result |
|---|---|
| Receipt failure after balance update but before order update | Balance, receipt, movement and outstanding units all remain at their before values |
| Transfer failure between source and destination updates | Both balances and task remainder remain unchanged |
| Departure failure after stock update but before reservation update | Stock, reservation, shipment status and history all roll back |
| Lost response after commit | Same reference returns saved result; balances and movements change once |
| Two orders each request 8 of 10 available units | Total reserved is at most 10; the second sees the remaining 2 and a 6-unit shortage |
| Two workers confirm the same remaining pick/put-away units | One succeeds; the other refreshes or receives 409; quantity never becomes negative |
| Automatic run competes with manual purchase submission | Both lock reorder settings; the second recalculates on-order and cannot order the same shortage twice |

## Consequences

- Stock, history and order totals stay consistent when a request fails or is repeated.
- Stock-changing operations need shared tests for retries, failures and concurrent requests.

## Alternatives considered

Independent writes could leave the order updated even if the inventory write fails.

## Related artifacts

[Feature 5](../../features/feature-5-inventory-control.md) · [Feature 10](../../features/feature-10-customer-order-management.md) · [Feature 12](../../features/feature-12-shipping-verification.md)
