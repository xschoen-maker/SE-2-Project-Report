# Feature: Order Picking

## Header

**Feature ID:** 11  
**Branch pattern:** feature/11-order-picking  
**Assignment branch:** design-final  
**Status:** Final design  
**Created:** 2026-10-09  
**Input:** Guide workers to the stock locations and record what they place in an order's tub.  
**Depends on:** [Feature 1 - Worker Accounts and Access](feature-1-worker-accounts-and-access.md), [Feature 19 - Warehouse Management](feature-19-warehouse-management.md), [Feature 5 - Inventory Control](feature-5-inventory-control.md), [Feature 10 - Customer Order Management](feature-10-customer-order-management.md)  
**Sources:** Presentation slide 5: Pick Orders from Customers; interview: workers walk to products, collect them into a tub, and take the tub to shipping.  
**Design basis:** Original requirements are retained except for the explicit final rules and linked feedback changes below.

## User Stories

### US-11.1: View an assigned pick
**As a** picker  
**I want to** see an order's items, quantities, and stock locations  
**So that** I know what to collect

**Priority:** P1  
**Independent test:** Open a confirmed order with reserved stock and view its pick list.  
**Acceptance scenarios:** See US-11.1 under Gherkin AC.

### US-11.2: Pick into a tub
**As a** picker  
**I want to** scan the item, location, and order tub and record the picked quantity  
**So that** shipping receives the correct products for the order

**Priority:** P1  
**Independent test:** Pick 12 reserved units into tub T100.  
**Acceptance scenarios:** See US-11.2 under Gherkin AC.

### US-11.3: Report a picking problem
**As a** picker  
**I want to** record a missing or damaged item instead of marking it picked  
**So that** staff can fix the shortage before shipping

**Priority:** P1  
**Independent test:** Report a shortage of 2 units on a 12-unit pick.  
**Acceptance scenarios:** See US-11.3 under Gherkin AC.

## Functional Requirements

- **FR-001**: Pick tasks MUST be created only for confirmed reserved order quantities.
- **FR-002**: Each tub MUST have a unique identifier and be linked to one active customer order at a time.
- **FR-003**: Tasks MUST show SKU, description, reserved units, and usable stock locations.
- **FR-004**: A pick MUST verify the scanned item, source location, order tub, and quantity.
- **FR-005**: Picking MUST move usable stock from storage to packing and keep the reservation; it MUST NOT reduce total warehouse on-hand.
- **FR-006**: Picked units MUST NOT exceed reserved units or stock at the selected source.
- **FR-007**: Shortages or damage MUST be recorded with a note and keep the unpicked remainder visible.
- **FR-008**: A task MUST NOT be completed until each reserved quantity is picked or the order commitment is explicitly changed.
- **FR-009**: Pick records MUST include worker and time and MUST not be applied twice.

- **FR-010:** The task list MUST show confirmed orders assigned to the picker, requested ship date, remaining units, and estimated minutes. Managers assign or reassign tasks. A task MUST be claimed atomically before picking.

- **FR-011:** The next-pick direction MUST select usable storage locations by walkSequence then location code, split a line when a bin cannot supply it, and recheck availability before each move. Show one source bin, SKU, item/case count, tub, and packing destination. Scan source, item, and tub before Confirm; wrong scans MUST NOT advance the sequence.

- **FR-012:** After the last valid pick, the screen MUST direct the worker to packing/shipping, require destination scan and handoff confirmation, and mark the task complete. Shortage keeps the remainder open for clerk resolution. Estimate = unpicked cases times configured minutesPerCase, with loose units counted as a case for this estimate.

## Assumptions

- A tub identifies one active order. Pickers move units to packing.

## Edge Cases

- The scanned tub belongs to another active order. Reject the pick and show a tub mismatch.

## Success Criteria

- **SC-001** · A valid pick moves units to packing and leaves on-hand and reservations in place.

## Key Entities

- **PickTask**: work for a confirmed order.
- **Tub**: identified container holding the order's goods.
- **PickLine**: actual quantity collected for an order line.

## Initial Data Model

### tubs

| Field | Type | Rules |
|-------|------|-------|
| id | INTEGER PK | Unique tub ID |
| code | STRING | Required; unique |
| customerOrderId | INTEGER FK | Current order; references customerOrders.id |

### pickTasks

| Field | Type | Rules |
|-------|------|-------|
| id | INTEGER PK | Unique task ID |
| customerOrderId | INTEGER FK | References customerOrders.id |
| assignedWorkerId | INTEGER FK | References workers.id |
| tubId | INTEGER FK | References tubs.id |
| status | ENUM | pending, in progress, needs review, completed |

### pickLines

| Field | Type | Rules |
|-------|------|-------|
| id | INTEGER PK | Unique pick entry |
| taskId | INTEGER FK | References pickTasks.id |
| orderLineId | INTEGER FK | References customerOrderLines.id |
| movementId | INTEGER FK | References stockMovements.id; unique |
| pickedUnits | INTEGER | Positive units |
| problemNote | TEXT | Optional; required for a reported problem |
| pickedAt | DATETIME | Required |

### pickDirectionSettings

| Field | Type | Rules |
|---|---|---|
| warehouseId | INTEGER PK FK | warehouses.id |
| minutesPerCase | DECIMAL(6,2) | Positive manager-configured estimate |

pickTasks also has `claimedAt DATETIME`. All picks save the unique operation reference in the Feature 5 movement. Only the assigned worker can claim or advance the task.

## Gherkin AC

### US-11.1 - View an assigned pick

#### Scenario: View an assigned pick
* **Given** a confirmed order has 12 reserved units
* **When** the picker opens its assigned task
* **Then** the task shows the item, required units, and locations holding usable stock

### US-11.2 - Pick into a tub

#### Scenario: Pick into a tub
* **Given** 12 reserved units are in a storage bin and tub T100 belongs to the order
* **When** the picker confirms moving 12 units from the bin into that tub at packing
* **Then** the pick records 12 units, the location balance moves to packing, and warehouse on-hand is unchanged

#### Scenario: Reject the wrong product
* **Given** a task requests SKU 240
* **When** the picker scans a different SKU for that task
* **Then** the system blocks the pick and stock remains unchanged

### US-11.3 - Report a picking problem

#### Scenario: Report a picking problem
* **Given** the task calls for 12 units but only 10 usable units are found
* **When** the picker records 10 picked units and a shortage note
* **Then** 2 units remain unpicked and the task is flagged for review

### Scenario: Walk to the next bin
* **Given** a line needs 6 units and walking bins A-01 and A-02 hold 4 each
* **When** 4 units from A-01 are scanned and confirmed into the correct tub
* **Then** next direction is A-02 for 2 units and warehouse on-hand is unchanged

### Scenario: Reject the wrong source scan
* **Given** the next direction is A-01
* **When** the picker scans B-01
* **Then** 400 is returned, no movement is posted and the direction remains A-01

### Scenario: Enforce Feature 11 role and record scope
* **Given** each allowed and forbidden role from this feature's API table and two records in different warehouse/customer/assignment scopes
* **When** each role opens the screen, invokes every listed action, and calls every listed API directly
* **Then** permitted in-scope operations follow their success response, forbidden operations return 403, missing sign-in returns 401, and allowed roles requesting another scope receive 404 without a write
* **And** the UI hides forbidden links and disables forbidden actions, and never shows fields outside the permitted response scope

## Data Ownership & Isolation

Picking owns tubs, tasks and pick records. Pickers work on assigned orders and use inventory to move stock to packing. Managers see progress. The API checks scope before returning or changing records.

## API Requirements

All listed roles require an active account. Manager access is across warehouses; all other staff roles are limited to workers.warehouseId. Purchasing clerk and dispatcher use the office clerk role. Customers use only Feature 17 routes. Fields not listed as input are rejected, including identity and role overrides. The server sets actor and timestamps.

Every endpoint below uses the same error shape `{"message":"Human-readable explanation."}`. Invalid input, unknown barcode, insufficient stock, or invalid workflow state returns `400`. Missing/expired sign-in returns `401`. A role forbidden from the operation returns `403` before record lookup. An allowed role requesting a missing or out-of-scope record returns `404`. Concurrent edit/claim or a reused operation reference with a different request returns `409`. An unexpected server failure returns `500` with a general error and rolls back writes. Collections contain only permitted records, even when a caller supplies another warehouse/customer filter. A matching committed operation reference returns its original result, with no repeated writes.

| Method | Endpoint | Allowed roles | Scope | Input or action | Success |
|--------|----------|------|------|-----------------|---------|
| `GET` | `/api/pick-tasks` | Manager, picker | Assigned warehouse and assigned task; claim lists include unclaimed eligible tasks | assigned tasks or manager view | 200 · tasks |
| `GET` | `/api/pick-tasks/{id}` | Manager, picker | Assigned warehouse and assigned task; claim lists include unclaimed eligible tasks | view order tub and stock locations | 200 · task |
| `POST` | `/api/pick-tasks/{id}/picks` | Manager, picker | Assigned warehouse and assigned task; claim lists include unclaimed eligible tasks | barcode sourceLocationId tubId units reference | 201 · pick |
| `POST` | `/api/pick-tasks/{id}/exceptions` | Manager, picker | Assigned warehouse and assigned task; claim lists include unclaimed eligible tasks | lineId type note | 201 · task |

Validation returns `400`. Missing sign-in returns `401` on protected routes. A role without the operation permission receives `403`. Missing or out-of-scope records return `404`. Error example: `{"message":"This tub belongs to another order."}`.

Example for `POST /api/pick-tasks/{id}/picks`.

Request: `{"barcode":"012345678901","sourceLocationId":12,"tubId":4,"units":1,"reference":"pick-20"}`

Response: `{"id":20,"tubId":4,"itemId":3,"units":1}`

| Method | Endpoint | Allowed roles | Scope | Input or action | Success |
|---|---|---|---|---|---|
| POST | `/api/pick-tasks/{id}/claim` | Manager, picker | Assigned warehouse and assigned task; claim lists include unclaimed eligible tasks | claim assigned work | 200 task, 409 claimed |
| GET | `/api/pick-tasks/{id}/next` | Manager, picker | Assigned warehouse and assigned task; claim lists include unclaimed eligible tasks | next unfinished step | 200 direction |
| PATCH | `/api/pick-tasks/{id}/assignee` | Manager | Assigned warehouse and assigned task; claim lists include unclaimed eligible tasks | workerId | 200 task |
| POST | `/api/pick-tasks/{id}/handoff` | Manager, picker | Assigned warehouse and assigned task; claim lists include unclaimed eligible tasks | packingLocationId reference | 200 completed task |

## Screen Requirements

Selection lists support search and status filtering, selecting a row, and opening its detail. Add opens an empty form. Save validates required fields and returns to the list; Cancel returns without saving. Deactivate retains history and checks references. Loading shows "Loading...", empty shows "No records to show.", and failed requests keep entered values with the API message. Actions are enabled only for the roles listed in the API table.

### View: Order Picking

- Route: `/order-picking`
- Fields: Order, tub ID, SKU or barcode, source bin, reserved units, picked units, exception note.
- Actions: Save pick, Report shortage or damage.
- [Screen image](../docs/ui/order-picking.png) · [Screen flow](../docs/ui/index.html#order-picking)

### View: Picking Directions

- Route: `/picking-scan`
- Fields: Task, Source location scan, Item or case UPC, Tub scan, Cases or units, Packing destination scan.
- Actions: Claim task, Confirm pick, Report shortage, Next step, Confirm handoff.
- [Screen image](../docs/ui/picking-scan.png) · [Screen flow](../docs/ui/index.html#picking-scan)

### View: Order Picking Selection

- Route: `/order-picking-list`
- Fields: Search, Status.
- Actions: Select a row, Open, Add / start.
- [Screen image](../docs/ui/order-picking-list.png) · [Screen flow](../docs/ui/index.html#order-picking-list)

## Definition of Done

- [ ] Check the Gherkin acceptance scenarios and the edge case above.
- [ ] Verify access through the UI and direct API requests.
- [ ] Check that the screen fields and API results support SC-001.

## Out of Scope

- Automatic picking routes.
