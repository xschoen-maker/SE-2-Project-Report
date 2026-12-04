# Feature: Stock Put Away

## Header

**Feature ID:** 9  
**Branch pattern:** feature/9-stock-put-away  
**Assignment branch:** design-final  
**Status:** Final design  
**Created:** 2026-10-09  
**Input:** Move received products into recorded storage locations.  
**Depends on:** [Feature 1 - Worker Accounts and Access](feature-1-worker-accounts-and-access.md), [Feature 19 - Warehouse Management](feature-19-warehouse-management.md), [Feature 5 - Inventory Control](feature-5-inventory-control.md), [Feature 8 - Supplier Receiving](feature-8-supplier-receiving.md)  
**Sources:** Presentation slide 5: Put Away Orders from Suppliers; Inventory.xlsx: Bin and Slot; interview: products stored wherever space is available.  
**Design basis:** Original requirements are retained except for the explicit final rules and linked feedback changes below.

## User Stories

### US-9.1: View put-away work
**As a** put-away worker  
**I want to** see received goods waiting for storage  
**So that** I know what still needs to be moved

**Priority:** P1  
**Independent test:** Post a receipt and find its usable units in the put-away queue.  
**Acceptance scenarios:** See US-9.1 under Gherkin AC.

### US-9.2: Move goods to storage
**As a** put-away worker  
**I want to** scan the item and destination and confirm the quantity moved  
**So that** the next worker can find the goods

**Priority:** P1  
**Independent test:** Move 24 units from receiving to a storage bin.  
**Acceptance scenarios:** See US-9.2 under Gherkin AC.

### US-9.3: Split goods between locations
**As a** put-away worker  
**I want to** record parts of a receipt in different bins  
**So that** the system matches the space actually used

**Priority:** P1  
**Independent test:** Move 10 of 24 units to one bin and 14 to another.  
**Acceptance scenarios:** See US-9.3 under Gherkin AC.

## Functional Requirements

- **FR-001**: Put-away tasks MUST reference posted usable receipts and show remaining units at receiving.
- **FR-002**: A transfer MUST identify item, source location, destination, units, worker, and time.
- **FR-003**: Source and destination MUST be different active locations in the same warehouse.
- **FR-004**: Destination MUST be a usable storage location for the item condition.
- **FR-005**: Transferred quantity MUST be positive and not exceed usable units at the source.
- **FR-006**: Partial transfers MUST leave remaining units on the task; completion MUST require all task units to be handled.
- **FR-007**: Transfers MUST change location balances without adding another receipt or changing warehouse total on-hand.
- **FR-008**: Scanning a case MUST use the saved item case size and show the resulting unit quantity.
- **FR-009**: A completed transfer MUST be applied once and kept in stock movement history.

- **FR-010:** Workers MUST see the oldest posted receipt first, receiving door, remaining cases and an estimated task time, and accept or skip it. Acceptance MUST claim the task atomically so a second worker receives 409. A manager can reassign an unfinished task.

- **FR-011:** The system MUST suggest an active bin already holding the item, otherwise an empty active storage bin, ordered by walkSequence then code. The worker MUST confirm space or choose another eligible location using Find item or Find empty location. Display one location, item, quantity, and next step at a time. Scan location then case, show units, and require Confirm before moving stock. A mismatch MUST leave balances unchanged.

- **FR-012:** The next direction MUST be recalculated after each confirmed partial transfer. Receipt status MUST become Put Away only when every usable receipt line has zero remainingUnits; damaged goods stay in the damaged area. Estimated minutes = remaining cases times a manager-configured minutesPerCase, shown as an estimate.

## Assumptions

- Put-away starts from a posted receipt with usable units remaining in receiving.

## Edge Cases

- The worker selects the receiving location as the destination. Reject the transfer and keep the task open.

## Success Criteria

- **SC-001** · Partial transfers update both locations while keeping total stock the same.

## Key Entities

- **PutAwayTask**: received units waiting to be stored.
- **StockMovement**: location transfer from Feature 5.

## Initial Data Model

### putAwayTasks

| Field | Type | Rules |
|-------|------|-------|
| id | INTEGER PK | Unique put-away task |
| receiptLineId | INTEGER FK | References supplierReceiptLines.id |
| sourceLocationId | INTEGER FK | References receiving location |
| assignedWorkerId | INTEGER FK | Optional; references workers.id |
| totalUnits, remainingUnits | INTEGER | Original accepted units and unhandled remainder |
| status | ENUM | pending, in progress, completed |

### putAwayTransfers

| Field | Type | Rules |
|-------|------|-------|
| id | INTEGER PK | Unique task transfer |
| taskId | INTEGER FK | References putAwayTasks.id |
| movementId | INTEGER FK | References stockMovements.id; unique |

### putAwayDirectionSettings

| Field | Type | Rules |
|---|---|---|
| warehouseId | INTEGER PK FK | warehouses.id |
| minutesPerCase | DECIMAL(6,2) | Positive staff-configured estimate |

putAwayTasks also has `claimedAt DATETIME`. The claim sets assignedWorkerId from the current session. The receipt derived Put Away status is true only when all usable tasks are complete.

## Gherkin AC

### US-9.1 - View put-away work

#### Scenario: View put-away work
* **Given** a posted receipt has 24 usable units at receiving
* **When** the worker opens pending put-away work
* **Then** the 24 units appear with their item and receiving location

### US-9.2 - Move goods to storage

#### Scenario: Move goods to storage
* **Given** 24 usable units are at receiving and an active storage bin exists
* **When** the worker confirms moving all 24 units to the bin
* **Then** receiving has zero, the bin has 24, and total usable stock is unchanged

#### Scenario: Reject moving more than is present
* **Given** 10 usable units remain at receiving
* **When** the worker attempts to put away 12 units
* **Then** the move is rejected and both location balances remain unchanged

### US-9.3 - Split goods between locations

#### Scenario: Split goods between locations
* **Given** 24 units are at receiving
* **When** the worker moves 10 to bin A and 14 to bin B
* **Then** both bin quantities are recorded and the task is complete

### Scenario: Follow put-away directions
* **Given** 24 units are at door R1 and bin A-02 is suggested
* **When** the worker scans A-03 instead of A-02
* **Then** 400 location mismatch is returned, zero units move, and A-02 remains the next direction

### Scenario: Finish partial put-away
* **Given** 24 units remain and the worker confirms 12 to A-02
* **When** the worker requests the next step
* **Then** 12 units remain and another confirmed eligible location is required before completion

### Scenario: Enforce Feature 9 role and record scope
* **Given** each allowed and forbidden role from this feature's API table and two records in different warehouse/customer/assignment scopes
* **When** each role opens the screen, invokes every listed action, and calls every listed API directly
* **Then** permitted in-scope operations follow their success response, forbidden operations return 403, missing sign-in returns 401, and allowed roles requesting another scope receive 404 without a write
* **And** the UI hides forbidden links and disables forbidden actions, and never shows fields outside the permitted response scope

## Data Ownership & Isolation

Put-away owns tasks and transfers. Workers see assigned tasks and post movements through Feature 5. Managers can view progress. The API checks scope before returning or changing records.

## API Requirements

All listed roles require an active account. Manager access is across warehouses; all other staff roles are limited to workers.warehouseId. Purchasing clerk and dispatcher use the office clerk role. Customers use only Feature 17 routes. Fields not listed as input are rejected, including identity and role overrides. The server sets actor and timestamps.

Every endpoint below uses the same error shape `{"message":"Human-readable explanation."}`. Invalid input, unknown barcode, insufficient stock, or invalid workflow state returns `400`. Missing/expired sign-in returns `401`. A role forbidden from the operation returns `403` before record lookup. An allowed role requesting a missing or out-of-scope record returns `404`. Concurrent edit/claim or a reused operation reference with a different request returns `409`. An unexpected server failure returns `500` with a general error and rolls back writes. Collections contain only permitted records, even when a caller supplies another warehouse/customer filter. A matching committed operation reference returns its original result, with no repeated writes.

| Method | Endpoint | Allowed roles | Scope | Input or action | Success |
|--------|----------|------|------|-----------------|---------|
| `GET` | `/api/put-away-tasks` | Manager, put-away worker | Assigned warehouse and assigned task; claim lists include unclaimed eligible tasks | assigned tasks or manager view | 200 · tasks |
| `GET` | `/api/put-away-tasks/{id}` | Manager, put-away worker | Assigned warehouse and assigned task; claim lists include unclaimed eligible tasks | view receipt and remainder | 200 · task |
| `POST` | `/api/put-away-tasks/{id}/transfers` | Manager, put-away worker | Assigned warehouse and assigned task; claim lists include unclaimed eligible tasks | scannedLocationCode scannedBarcode destinationLocationId units reference | 201 · transfer and remainder |

Validation returns `400`. Missing sign-in returns `401` on protected routes. A role without the operation permission receives `403`. Missing or out-of-scope records return `404`. Error example: `{"message":"Choose a destination other than receiving."}`.

Example for `POST /api/put-away-tasks/{id}/transfers`.

Request: `{"scannedLocationCode":"A-02","scannedBarcode":"012345678901","destinationLocationId":12,"units":6,"reference":"transfer-5"}`

Response: `{"id":5,"units":6,"remainingUnits":6}`

| Method | Endpoint | Allowed roles | Scope | Input or action | Success |
|---|---|---|---|---|---|
| POST | `/api/put-away-tasks/{id}/claim` | Manager, put-away worker | Assigned warehouse and assigned task; claim lists include unclaimed eligible tasks | accept or skip | 200 task, 409 already claimed |
| GET | `/api/put-away-tasks/{id}/next` | Manager, put-away worker | Assigned warehouse and assigned task; claim lists include unclaimed eligible tasks | current remainder | 200 location item cases units estimatedMinutes |
| PATCH | `/api/put-away-tasks/{id}/assignee` | Manager | Assigned warehouse and assigned task; claim lists include unclaimed eligible tasks | workerId | 200 reassigned task |

## Screen Requirements

Selection lists support search and status filtering, selecting a row, and opening its detail. Add opens an empty form. Save validates required fields and returns to the list; Cancel returns without saving. Deactivate retains history and checks references. Loading shows "Loading...", empty shows "No records to show.", and failed requests keep entered values with the API message. Actions are enabled only for the roles listed in the API table.

### View: Put-Away

- Route: `/put-away`
- Fields: Receipt, item or barcode, receiving location, destination bin, units remaining.
- Actions: Save transfer.
- [Screen image](../docs/ui/put-away.png) · [Screen flow](../docs/ui/index.html#put-away)

### View: Put-Away Directions

- Route: `/put-away-scan`
- Fields: Task, Location scan, Case or item UPC, Cases, Converted units.
- Actions: Accept task, Skip task, Find item, Find empty location, Confirm transfer, Next step.
- [Screen image](../docs/ui/put-away-scan.png) · [Screen flow](../docs/ui/index.html#put-away-scan)

### View: Put-Away Selection

- Route: `/put-away-list`
- Fields: Search, Status.
- Actions: Select a row, Open, Add / start.
- [Screen image](../docs/ui/put-away-list.png) · [Screen flow](../docs/ui/index.html#put-away-list)

## Definition of Done

- [ ] Check the Gherkin acceptance scenarios and the edge case above.
- [ ] Verify access through the UI and direct API requests.
- [ ] Check that the screen fields and API results support SC-001.

## Out of Scope

- Shelf-size calculations and shortest-path optimization.
