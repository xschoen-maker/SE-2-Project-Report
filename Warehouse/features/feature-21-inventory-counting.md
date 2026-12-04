# Feature: Inventory Counting

## Header

**Feature ID:** 21  
**Assignment branch:** design-final  
**Status:** Final design  
**Updated:** 2026-12-04  
**Sources:** Warehouse Features and Stories, Warehouse UI Slides, and Professor North's PR #3 review.  
**Depends on:** [Accounts](feature-1-worker-accounts-and-access.md), [Inventory](feature-5-inventory-control.md).

## User Stories

### US-21.1: Inventory Counting
**As a** warehouse worker **I want to** count an assigned aisle **so that** the manager can correct inventory from a physical count.

**Priority:** P1  
**Independent test:** Count aisle A.

## Functional Requirements

- **FR-001:** Managers or office clerks MUST create a count for a warehouse and aisle/bin prefix and assign a worker.
- **FR-002:** The worker MUST scan location and item, enter a nonnegative whole-unit count, and see case-to-unit conversion. Unknown item or wrong aisle MUST be rejected.
- **FR-003:** Managers MUST review counted versus saved balances and post differences with a reason through Feature 5 correction transactions.
- **FR-004:** A movement after count start MUST mark the affected line stale. Posting MUST return 409 until that location/item is recounted. Counts MUST NOT silently overwrite newer movements.
- **FR-005:** Each count posting MUST use a unique operation reference. Reserved-stock conflicts MUST be resolved before correction. Posted counts MUST remain in history.

## Assumptions

Aisle uses the existing bin label prefix. Inventory remains available for work during counting, with stale-line detection.

## Edge Cases

Reject stale count. 409 is returned and a recount is required before any correction

## Success Criteria

- **SC-001:** All acceptance scenarios below pass, including denied access and rejected changes.

## Key Entities

- **inventoryCounts** owns the records described below.
- **inventoryCountLines** owns the records described below.

## Initial Data Model

### inventoryCounts

| Field | Type | Rules |
|---|---|---|
| id | INTEGER PK | Unique |
| warehouseId, assignedWorkerId, createdById | INTEGER FK | Warehouse, worker and account |
| aislePrefix | STRING | Required bin prefix |
| status | ENUM | open, counted, posted |
| startedAt, postedAt | DATETIME | Server times |

### inventoryCountLines

| Field | Type | Rules |
|---|---|---|
| id | INTEGER PK | Unique |
| countId, locationId, itemId | INTEGER FK | Unique tuple |
| condition | ENUM | usable or damaged |
| expectedUnits, countedUnits | INTEGER | Nonnegative |
| balanceVersion | INTEGER | Version at count, rejects concurrent changes |
| countedAt | DATETIME | Time of last physical count |

## Gherkin AC

### Scenario: Count aisle A
* **Given** A-02 has 12 recorded units
* **When** the assigned worker counts 10 and a manager posts with reason
* **Then** a correction records 12 before and 10 after, once

### Scenario: Reject stale count
* **Given** A-02 was counted and then a receipt moved stock into A-02
* **When** a manager posts the older count
* **Then** 409 is returned and a recount is required before any correction

### Scenario: Enforce Feature 21 role and record scope
* **Given** each allowed and forbidden role from this feature's API table and two records in different warehouse/customer/assignment scopes
* **When** each role opens the screen, invokes every listed action, and calls every listed API directly
* **Then** permitted in-scope operations follow their success response, forbidden operations return 403, missing sign-in returns 401, and allowed roles requesting another scope receive 404 without a write
* **And** the UI hides forbidden links and disables forbidden actions, and never shows fields outside the permitted response scope

## Data Ownership & Isolation

Owns count sessions and observed quantities. Feature 5 owns balance corrections. Workers access only assigned counts in their warehouse. Managers review and post corrections; customers have no access.

## API Requirements

All listed roles require an active account. Manager access is across warehouses; all other staff roles are limited to workers.warehouseId. Purchasing clerk and dispatcher use the office clerk role. Customers use only Feature 17 routes. Fields not listed as input are rejected, including identity and role overrides. The server sets actor and timestamps.

Every endpoint below uses the same error shape `{"message":"Human-readable explanation."}`. Invalid input, unknown barcode, insufficient stock, or invalid workflow state returns `400`. Missing/expired sign-in returns `401`. A role forbidden from the operation returns `403` before record lookup. An allowed role requesting a missing or out-of-scope record returns `404`. Concurrent edit/claim or a reused operation reference with a different request returns `409`. An unexpected server failure returns `500` with a general error and rolls back writes. Collections contain only permitted records, even when a caller supplies another warehouse/customer filter. A matching committed operation reference returns its original result, with no repeated writes.

| Method | Endpoint | Allowed roles | Scope | Input or action | Success |
|---|---|---|---|---|---|
| GET | `/api/inventory-counts` | Manager, office clerk, assigned warehouse worker | Assigned warehouse; worker only assigned count; only manager posts | warehouseId status | 200 counts |
| POST | `/api/inventory-counts` | Manager, office clerk | Assigned warehouse; worker only assigned count; only manager posts | warehouseId aislePrefix assignedWorkerId | 201 count |
| PUT | `/api/inventory-counts/{id}/lines/{lineId}` | Manager, office clerk, assigned warehouse worker | Assigned warehouse; worker only assigned count; only manager posts | location barcode countedUnits balanceVersion | 200 counted line |
| POST | `/api/inventory-counts/{id}/post` | Manager | Assigned warehouse; worker only assigned count; only manager posts | reason reference | 200 posted count |

## Screen Requirements

Selection lists support search and status filtering, selecting a row, and opening its detail. Add opens an empty form. Save validates required fields and returns to the list; Cancel returns without saving. Deactivate retains history and checks references. Loading shows "Loading...", empty shows "No records to show.", and failed requests keep entered values with the API message. Actions are enabled only for the roles listed in the API table.

### View: Inventory Count

- Route: `/count`
- Fields: Warehouse, Aisle prefix, Assigned worker, Count reference, Reason.
- Actions: Start count, Review differences, Post count.
- [Screen image](../docs/ui/count.png) · [Screen flow](../docs/ui/index.html#count)

### View: Count by Scanning

- Route: `/count-scan`
- Fields: Count, Location scan, UPC scan, Counted cases, Loose units, Converted units.
- Actions: Save count, Next location, Finish count.
- [Screen image](../docs/ui/count-scan.png) · [Screen flow](../docs/ui/index.html#count-scan)

### View: Inventory Count Selection

- Route: `/count-list`
- Fields: Search, Status.
- Actions: Select a row, Open, Add / start.
- [Screen image](../docs/ui/count-list.png) · [Screen flow](../docs/ui/index.html#count-list)

## Definition of Done

- [ ] Pass all Gherkin scenarios through UI and direct API requests.
- [ ] Check role and record scope on every route.
- [ ] Verify saved values and all screen images match this specification.

## Out of Scope

Automatic count scheduling and stock valuation.
