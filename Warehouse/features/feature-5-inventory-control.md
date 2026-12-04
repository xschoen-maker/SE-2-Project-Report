# Feature: Inventory Control

## Header

**Feature ID:** 5  
**Branch pattern:** feature/5-inventory-control  
**Assignment branch:** design-final  
**Status:** Final design  
**Created:** 2026-10-09  
**Input:** Keep accurate stock counts by item, warehouse location, and condition.  
**Depends on:** [Feature 1 - Worker Accounts and Access](feature-1-worker-accounts-and-access.md), [Feature 19 - Warehouse Management](feature-19-warehouse-management.md), [Feature 3 - Item Catalog Management](feature-3-item-catalog-management.md)  
**Sources:** Inventory.xlsx: Inv, Bin, Slot; interview: manual counts, human error, damage, and products stored wherever space is available.  
**Design basis:** Original requirements are retained except for the explicit final rules and linked feedback changes below.

## User Stories

### US-5.1: Find stock by location
**As a** warehouse worker  
**I want to** see where an item is stored and how much is there  
**So that** I can find products even when storage is not arranged by product

**Priority:** P1  
**Independent test:** Find an item held in two bins and check their combined stock.  
**Acceptance scenarios:** See US-5.1 under Gherkin AC.

### US-5.2: Correct a count
**As a** manager  
**I want to** record a counted quantity and the reason for a correction  
**So that** the system matches stock actually in the building

**Priority:** P1  
**Independent test:** Correct a count from 30 to 28 and review the movement history.  
**Acceptance scenarios:** See US-5.2 under Gherkin AC.

### US-5.3: Record damaged goods
**As a** receiving worker  
**I want to** separate damaged units from usable stock  
**So that** damaged goods are not promised to customers

**Priority:** P1  
**Independent test:** Mark 2 of 24 units damaged and check available stock.  
**Acceptance scenarios:** See US-5.3 under Gherkin AC.

### US-5.4: Protect available quantities
**As an** office clerk  
**I want to** see stock already committed to orders  
**So that** two customers are not promised the same goods

**Priority:** P1  
**Independent test:** Reserve 8 of 10 units and check available quantity.  
**Acceptance scenarios:** See US-5.4 under Gherkin AC.

## Functional Requirements

- **FR-001**: Stock MUST be recorded by warehouse, location, item, and usable or damaged condition.
- **FR-002**: All quantities MUST be whole individual units; case quantities MUST be converted using a saved case size.
- **FR-003**: Usable on-hand MUST include received usable goods in receiving, storage, packing, and shipping locations until shipment leaves.
- **FR-004**: Damaged stock MUST be shown separately and MUST NOT be included in usable on-hand or available-to-order quantities.
- **FR-005**: Reserved quantity MUST include active customer order commitments from Feature 10; available-to-order MUST equal usable on-hand minus reserved quantity.
- **FR-006**: Receiving MUST add stock once; put-away and picking MUST move stock without changing total on-hand; shipment departure MUST deduct stock once.
- **FR-007**: Authorized count corrections MUST include the old quantity, new quantity, reason, actor, and time.
- **FR-008**: Updates MUST prevent negative balances and duplicate processing of the same movement.
- **FR-009**: A correction below reserved stock MUST be blocked until staff resolve the affected commitments.
- **FR-010**: Recorded stock movements MUST be preserved; corrections MUST use additional movements rather than rewriting history.

## Assumptions

- Quantities are whole individual units. Availability is calculated per item and warehouse.

## Edge Cases

- A correction would leave fewer usable units than reserved. Reject the correction and show affected commitments.

## Success Criteria

- **SC-001** · Stock changes once per operation and history shows the worker, time and reason for corrections.

## Key Entities

- **StockBalance**: item quantity in a warehouse location and condition.
- **StockMovement**: recorded receipt, transfer, shipment, damage, or count correction.
- **Reservation**: active customer order commitment introduced in Feature 10; physical stock is not removed by reserving it.

## Initial Data Model

### stockBalances

| Field | Type | Rules |
|-------|------|-------|
| id | INTEGER PK | Unique balance ID |
| locationId | INTEGER FK | References locations.id; warehouse follows from location |
| itemId | INTEGER FK | References items.id |
| condition | ENUM | usable or damaged |
| quantity | INTEGER | Nonnegative; unique per location, item, and condition |

### stockMovements

| Field | Type | Rules |
|-------|------|-------|
| id | INTEGER PK | Unique movement ID |
| reference | STRING | Unique operation reference prevents repeat posting |
| itemId | INTEGER FK | References items.id |
| fromLocationId, toLocationId | INTEGER FK | Optional location links depending on movement type |
| fromCondition, toCondition | ENUM | usable or damaged where applicable |
| quantity | INTEGER | Positive units moved; correction also stores direction |
| type | ENUM | receipt, transfer, shipment, damage, correction |
| quantityBefore, quantityAfter | INTEGER | Required for count corrections; old and corrected balances |
| reason | TEXT | Required for damage and correction |
| actorId | INTEGER FK | References userAccounts.id |
| recordedAt | DATETIME | Required |

stockBalances also has `version INTEGER`, incremented on every committed change. Feature 21 uses this version to detect stale counts.

## Gherkin AC

### US-5.1 - Find stock by location

#### Scenario: Find stock by location
* **Given** an item has 12 usable units in one bin and 18 in another
* **When** the worker opens that item's stock
* **Then** both bins appear and usable on-hand quantity is 30

### US-5.2 - Correct a count

#### Scenario: Correct a count
* **Given** the system shows 30 usable units and the counted quantity is 28
* **When** an authorized manager saves a correction with a reason
* **Then** on-hand becomes 28 and history records a decrease of 2, the worker, and the time

#### Scenario: Reject an impossible correction
* **Given** 10 units are reserved and the location contains 12 usable units
* **When** the manager corrects usable stock to 8 without resolving reservations
* **Then** the correction is blocked and the commitments are identified

### US-5.3 - Record damaged goods

#### Scenario: Record damaged goods
* **Given** 24 usable units are in a location
* **When** the worker records 2 damaged units and a reason
* **Then** usable stock becomes 22, damaged stock becomes 2, and the change is recorded

### US-5.4 - Protect available quantities

#### Scenario: Protect available quantities
* **Given** usable on-hand stock is 10 and reservations total 8
* **When** the clerk checks availability
* **Then** available-to-order quantity is 2 and physical on-hand remains 10

### Scenario: Enforce Feature 5 role and record scope
* **Given** each allowed and forbidden role from this feature's API table and two records in different warehouse/customer/assignment scopes
* **When** each role opens the screen, invokes every listed action, and calls every listed API directly
* **Then** permitted in-scope operations follow their success response, forbidden operations return 403, missing sign-in returns 401, and allowed roles requesting another scope receive 404 without a write
* **And** the UI hides forbidden links and disables forbidden actions, and never shows fields outside the permitted response scope

## Data Ownership & Isolation

Inventory owns balances and stock movements. Feature 10 owns reservations. Receiving, put-away, picking and shipping request movements through the inventory service in their transaction. The API checks scope before returning or changing records.

## API Requirements

All listed roles require an active account. Manager access is across warehouses; all other staff roles are limited to workers.warehouseId. Purchasing clerk and dispatcher use the office clerk role. Customers use only Feature 17 routes. Fields not listed as input are rejected, including identity and role overrides. The server sets actor and timestamps.

Every endpoint below uses the same error shape `{"message":"Human-readable explanation."}`. Invalid input, unknown barcode, insufficient stock, or invalid workflow state returns `400`. Missing/expired sign-in returns `401`. A role forbidden from the operation returns `403` before record lookup. An allowed role requesting a missing or out-of-scope record returns `404`. Concurrent edit/claim or a reused operation reference with a different request returns `409`. An unexpected server failure returns `500` with a general error and rolls back writes. Collections contain only permitted records, even when a caller supplies another warehouse/customer filter. A matching committed operation reference returns its original result, with no repeated writes.

| Method | Endpoint | Allowed roles | Scope | Input or action | Success |
|--------|----------|------|------|-----------------|---------|
| `GET` | `/api/inventory` | Manager, receiving worker, put-away worker, picker, shipping clerk, office clerk | Assigned warehouse records only | warehouseId itemId locationId filters | 200 · balances and availability |
| `GET` | `/api/inventory/movements` | Manager, receiving worker, put-away worker, picker, shipping clerk, office clerk | Assigned warehouse records only | warehouseId itemId filters | 200 · movements |
| `POST` | `/api/inventory/corrections` | Manager | Assigned warehouse records only | locationId itemId countedQuantity reason reference | 201 · movement |
| `POST` | `/api/inventory/damage` | Manager, receiving worker, put-away worker, picker, shipping clerk, office clerk | Assigned warehouse records only | locationId itemId quantity reason reference | 201 · movement |

Validation returns `400`. Missing sign-in returns `401` on protected routes. A role without the operation permission receives `403`. Missing or out-of-scope records return `404`. Error example: `{"message":"This adjustment would leave too little stock for reserved orders."}`.

Example for `POST /api/inventory/corrections`.

Request: `{"locationId":12,"itemId":3,"countedQuantity":28,"reason":"Physical count","reference":"count-14"}`

Response: `{"id":14,"type":"correction","quantityBefore":30,"quantityAfter":28,"reference":"count-14"}`

## Screen Requirements

Selection lists support search and status filtering, selecting a row, and opening its detail. Add opens an empty form. Save validates required fields and returns to the list; Cancel returns without saving. Deactivate retains history and checks references. Loading shows "Loading...", empty shows "No records to show.", and failed requests keep entered values with the API message. Actions are enabled only for the roles listed in the API table.

### View: Inventory

- Route: `/inventory`
- Fields: Warehouse, SKU, location, usable units, damaged units, reserved units, reason.
- Actions: Find stock, Save correction, Record damage.
- [Screen image](../docs/ui/inventory.png) · [Screen flow](../docs/ui/index.html#inventory)

## Definition of Done

- [ ] Check the Gherkin acceptance scenarios and the edge case above.
- [ ] Verify access through the UI and direct API requests.
- [ ] Check that the screen fields and API results support SC-001.

## Out of Scope

- Inventory valuation and automatic cycle-count scheduling.
