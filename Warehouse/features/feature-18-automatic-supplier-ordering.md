# Feature: Automatic Supplier Ordering

## Header

**Feature ID:** 18  
**Assignment branch:** design-final  
**Status:** Final design  
**Updated:** 2026-12-04  
**Sources:** Warehouse Features and Stories, Warehouse UI Slides, and Professor North's PR #3 review.  
**Depends on:** [Accounts](feature-1-worker-accounts-and-access.md), [Inventory](feature-5-inventory-control.md).

## User Stories

### US-18.1: Automatic Supplier Ordering
**As a** manager **I want to** enable automatic replenishment **so that** low-stock items create supplier orders without repeated manual entry.

**Priority:** P1  
**Independent test:** Generate whole-case order.

## Functional Requirements

- **FR-001:** A manager MUST enable or disable automatic ordering per warehouse and select the daily local run time. Disabled is the initial state.
- **FR-002:** Each run MUST use Feature 6 min/max and outstanding-on-order rules with the selected active supplier. Zero suggestions MUST create no order.
- **FR-003:** Eligible lines MUST be grouped by supplier and warehouse. Supplier minimums, case sizes, costs, and lead times MUST pass Feature 7 validation before submission.
- **FR-004:** The run MUST create and submit eligible purchase orders atomically through Feature 7. Lines below supplier minimum or with invalid settings MUST remain flagged for clerk review, with no on-order increase.
- **FR-005:** A unique warehouse and scheduled-date reference MUST prevent duplicate runs. Concurrent manual submission and automatic runs MUST lock the same reorder settings before recalculating the shortage.
- **FR-006:** Submitted orders MUST count toward on-order immediately. A retry MUST return existing orders, even after a lost response.
- **FR-007:** The result MUST show created PO numbers, skipped items, reasons, totals, and run time. Supplier transmission MUST use Feature 7 printable document and a clerk-recorded sent time. Automatic ordering does not imply automatic email or EDI.

## Assumptions

Design choice for review: one configured daily run per warehouse. Missed runs execute once when service resumes, using current stock. Managers can run the current date manually.

## Edge Cases

Below supplier minimum. the item is listed for review and no submitted order or on-order quantity is created

## Success Criteria

- **SC-001:** All acceptance scenarios below pass, including denied access and rejected changes.

## Key Entities

- **automaticOrderSettings** owns the records described below.
- **automaticOrderRuns** owns the records described below.
- **automaticOrderResults** owns the records described below.

## Initial Data Model

### automaticOrderSettings

| Field | Type | Rules |
|---|---|---|
| warehouseId | INTEGER PK FK | warehouses.id |
| enabled | BOOLEAN | Default false |
| localRunTime | TIME | Required when enabled |
| timezone | STRING | Warehouse time zone |

### automaticOrderRuns

| Field | Type | Rules |
|---|---|---|
| id | INTEGER PK | Unique |
| warehouseId, startedById | INTEGER FK | Warehouse and account, startedById nullable for scheduled run |
| scheduledDate | DATE | Unique with warehouseId |
| status | ENUM | completed or needs review |
| startedAt, completedAt | DATETIME | Run history |

### automaticOrderResults

| Field | Type | Rules |
|---|---|---|
| runId, itemId, purchaseOrderId | INTEGER FK | PO may be absent for skipped item |
| outcome, reason | STRING | Created, zero, invalid, or below minimum |

## Gherkin AC

### Scenario: Generate whole-case order
* **Given** enabled settings have onHand 10, min 15, max 50, onOrder 0, case size 12 and supplier minimum met
* **When** the daily run executes
* **Then** one submitted PO for 4 cases is created and 48 units are on-order

### Scenario: Retry after lost response
* **Given** that run committed but its response was lost
* **When** the same warehouse and scheduled date run is retried
* **Then** the existing PO is returned and no stock or on-order value increases twice

### Scenario: Below supplier minimum
* **Given** a positive suggestion fails the supplier minimum
* **When** the run executes
* **Then** the item is listed for review and no submitted order or on-order quantity is created

### Scenario: Enforce Feature 18 role and record scope
* **Given** each allowed and forbidden role from this feature's API table and two records in different warehouse/customer/assignment scopes
* **When** each role opens the screen, invokes every listed action, and calls every listed API directly
* **Then** permitted in-scope operations follow their success response, forbidden operations return 403, missing sign-in returns 401, and allowed roles requesting another scope receive 404 without a write
* **And** the UI hides forbidden links and disables forbidden actions, and never shows fields outside the permitted response scope

## Data Ownership & Isolation

Owns schedule and run results. Feature 7 owns all generated orders. Only manager can enable or run automation. Office clerks can read results. The scheduled job uses the same domain rules and warehouse scope as the manager operation.

## API Requirements

All listed roles require an active account. Manager access is across warehouses; all other staff roles are limited to workers.warehouseId. Purchasing clerk and dispatcher use the office clerk role. Customers use only Feature 17 routes. Fields not listed as input are rejected, including identity and role overrides. The server sets actor and timestamps.

Every endpoint below uses the same error shape `{"message":"Human-readable explanation."}`. Invalid input, unknown barcode, insufficient stock, or invalid workflow state returns `400`. Missing/expired sign-in returns `401`. A role forbidden from the operation returns `403` before record lookup. An allowed role requesting a missing or out-of-scope record returns `404`. Concurrent edit/claim or a reused operation reference with a different request returns `409`. An unexpected server failure returns `500` with a general error and rolls back writes. Collections contain only permitted records, even when a caller supplies another warehouse/customer filter. A matching committed operation reference returns its original result, with no repeated writes.

| Method | Endpoint | Allowed roles | Scope | Input or action | Success |
|---|---|---|---|---|---|
| GET | `/api/automatic-orders/settings` | Manager, office clerk | Assigned warehouse records only automatic order settings/results | warehouseId | 200 settings |
| PUT | `/api/automatic-orders/settings/{warehouseId}` | Manager | Assigned warehouse records only automatic order settings/results | enabled localRunTime timezone | 200 settings |
| POST | `/api/automatic-orders/runs` | Manager | Assigned warehouse records only automatic order settings/results | warehouseId scheduledDate | 201 result, 200 replay |
| GET | `/api/automatic-orders/runs` | Manager, office clerk | Assigned warehouse records only automatic order settings/results | warehouseId date | 200 results |

## Screen Requirements

Selection lists support search and status filtering, selecting a row, and opening its detail. Add opens an empty form. Save validates required fields and returns to the list; Cancel returns without saving. Deactivate retains history and checks references. Loading shows "Loading...", empty shows "No records to show.", and failed requests keep entered values with the API message. Actions are enabled only for the roles listed in the API table.

### View: Automatic Orders

- Route: `/automatic-orders`
- Fields: Warehouse, Enabled, Daily local run time, Timezone, Scheduled date.
- Actions: Save schedule, Run now, View result.
- [Screen image](../docs/ui/automatic-orders.png) · [Screen flow](../docs/ui/index.html#automatic-orders)

### View: Automatic Orders Selection

- Route: `/automatic-orders-list`
- Fields: Search, Status.
- Actions: Select a row, Open, Add / start.
- [Screen image](../docs/ui/automatic-orders-list.png) · [Screen flow](../docs/ui/index.html#automatic-orders-list)

## Definition of Done

- [ ] Pass all Gherkin scenarios through UI and direct API requests.
- [ ] Check role and record scope on every route.
- [ ] Verify saved values and all screen images match this specification.

## Out of Scope

Automatic supplier messaging, alternate-supplier optimization, and forecasting services.
