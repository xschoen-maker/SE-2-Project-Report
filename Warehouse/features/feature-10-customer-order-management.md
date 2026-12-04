# Feature: Customer Order Management

## Header

**Customer master:** [Feature 20](feature-20-customer-management.md).

**Feature ID:** 10  
**Branch pattern:** feature/10-customer-order-management  
**Assignment branch:** design-final  
**Status:** Final design  
**Created:** 2026-10-09  
**Input:** Record store orders, reserve available stock, and track the order through fulfillment.  
**Depends on:** [Feature 1 - Worker Accounts and Access](feature-1-worker-accounts-and-access.md), [Feature 3 - Item Catalog Management](feature-3-item-catalog-management.md), [Feature 4 - Supplier Management](feature-4-supplier-management.md), [Feature 5 - Inventory Control](feature-5-inventory-control.md)  
**Sources:** Customer_Order.docx: customer number, PO number, SKU, description, quantity, price, totals, authorization, date; interview: fax orders and stock shortages.  
**Design basis:** Original requirements are retained except for the explicit final rules and linked feedback changes below.

## User Stories

### US-10.1: Enter a store order
**As an** office clerk  
**I want to** enter the products a store ordered by fax or phone  
**So that** the order can be processed without a paper-only record

**Priority:** P1  
**Independent test:** Save 3 units at a price of 2.85 and check the total.  
**Acceptance scenarios:** See US-10.1 under Gherkin AC.

### US-10.2: Confirm available stock
**As an** office clerk  
**I want to** reserve the stock the warehouse can supply  
**So that** the store is not promised unavailable items

**Priority:** P1  
**Independent test:** Confirm an order for 8 units when 10 are available.  
**Acceptance scenarios:** See US-10.2 under Gherkin AC.

### US-10.3: Handle a shortage
**As an** office clerk  
**I want to** see which requested quantities cannot be filled  
**So that** I can discuss shortages with the store

**Priority:** P1  
**Independent test:** Request 12 units when only 10 are available.  
**Acceptance scenarios:** See US-10.3 under Gherkin AC.

### US-10.4: Cancel unshipped quantities
**As an** office clerk  
**I want to** cancel quantities the store no longer wants  
**So that** unused commitments return to available stock

**Priority:** P1  
**Independent test:** Cancel 4 reserved but unpicked units.  
**Acceptance scenarios:** See US-10.4 under Gherkin AC.

## Functional Requirements

- **FR-001**: Orders MUST link a customer, unique warehouse order number, customer PO number when supplied, order date, source, and authorized worker.
- **FR-002**: Order lines MUST save item, SKU and description snapshots, requested whole units, and selling price per unit.
- **FR-003**: Line totals MUST equal quantity multiplied by saved price; order total MUST equal its line totals with exact currency arithmetic.
- **FR-004**: Draft orders MUST NOT reserve stock.
- **FR-005**: Confirming MUST reserve only current available stock and MUST perform an atomic availability check so concurrent orders cannot reserve the same units.
- **FR-006**: Requested, reserved, picked, shipped, cancelled, and unfilled quantities MUST be distinguished.
- **FR-007**: A shortage MUST remain visible; the system MUST NOT show an unfilled quantity as shipped or guaranteed.
- **FR-008**: Cancelling unpicked and unshipped units MUST release their reservation without deducting physical stock.
- **FR-009**: Picked quantities MUST return from packing to a recorded usable location before cancellation releases them; shipped quantities require a separate return policy.
- **FR-010**: States MUST distinguish draft, confirmed, partly fulfilled, fulfilled, and cancelled; completion MUST require all lines to be supplied or explicitly cancelled.

- **FR-011:** Store discount MUST be applied to the current selling unit price, rounded to two decimals, then saved with baseUnitPrice and discountPercent on each order line. Existing confirmed orders MUST retain their price snapshot when the customer discount changes.

## Assumptions

- An order may be partly reserved. Order lines keep the price used for that order.

## Edge Cases

- Two orders try to reserve the same last units. Reserve only the units still available in each confirmation and show shortages.

## Success Criteria

- **SC-001** · Drafts reserve zero units. Confirmation and cancellation keep reservations and order quantities consistent.

## Key Entities

- **CustomerOrder**: store's request and processing status.
- **CustomerOrderLine**: requested quantities and saved selling price.
- **StockReservation**: active unshipped stock committed to an order line.

## Initial Data Model

### customerOrders

| Field | Type | Rules |
|-------|------|-------|
| id | INTEGER PK | Unique order ID |
| orderNumber | STRING | Required; unique |
| customerId | INTEGER FK | References customers.id |
| customerPoNumber | STRING | Optional store PO reference |
| orderDate | DATE | Required |
| source | ENUM | office entry or online |
| status | ENUM | draft, confirmed, partly fulfilled, fulfilled, cancelled |
| authorizedById | INTEGER FK | References userAccounts.id |

### customerOrderLines

| Field | Type | Rules |
|-------|------|-------|
| id | INTEGER PK | Unique line ID |
| orderId | INTEGER FK | References customerOrders.id |
| itemId | INTEGER FK | References items.id |
| sku, description | STRING | Saved snapshots |
| requestedUnits, cancelledUnits | INTEGER | Requested positive units; cancelled nonnegative units |
| baseUnitPrice, unitPrice | DECIMAL(12,2) | Saved base and discounted prices |
| discountPercent | DECIMAL(5,2) | Snapshot from Feature 20 |

### stockReservations

| Field | Type | Rules |
|-------|------|-------|
| id | INTEGER PK | Unique reservation ID |
| orderLineId | INTEGER FK | References customerOrderLines.id |
| warehouseId | INTEGER FK | References warehouses.id |
| remainingUnits | INTEGER | Reserved unshipped units; nonnegative |
| createdAt | DATETIME | Required |

customerOrders also has `warehouseId INTEGER FK` to warehouses.id. Warehouse scope is checked before order lookup or modification.

## Gherkin AC

### US-10.1 - Enter a store order

#### Scenario: Enter a store order
* **Given** customer 137 and an active item exist
* **When** the clerk saves an order for 3 units at 2.85 each
* **Then** the line total is 8.55 and the order is linked to customer 137

### US-10.2 - Confirm available stock

#### Scenario: Confirm available stock
* **Given** 10 units are available and an order requests 8
* **When** the clerk confirms the order
* **Then** 8 units are reserved, 2 remain available, and physical on-hand stays 10

#### Scenario: Prevent two orders reserving the same stock
* **Given** 10 units are available and two orders each request 8
* **When** both orders are confirmed at the same time
* **Then** the total reserved quantity does not exceed 10 and the remaining shortage is shown

### US-10.3 - Handle a shortage

#### Scenario: Handle a shortage
* **Given** an order requests 12 units and only 10 are available
* **When** the clerk confirms the available quantity
* **Then** 10 units are reserved and 2 remain visibly unfilled without a delivery promise

### US-10.4 - Cancel unshipped quantities

#### Scenario: Cancel unshipped quantities
* **Given** an order has 4 reserved unpicked units
* **When** an authorized clerk cancels those units
* **Then** the reservation is released, the cancellation is saved, and physical stock stays unchanged

### Scenario: Apply store discount
* **Given** unit price is 2.00 and the store discount is 10 percent
* **When** the clerk saves 3 units
* **Then** unitPrice is 1.80 and line total is 5.40

### Scenario: Enforce Feature 10 role and record scope
* **Given** each allowed and forbidden role from this feature's API table and two records in different warehouse/customer/assignment scopes
* **When** each role opens the screen, invokes every listed action, and calls every listed API directly
* **Then** permitted in-scope operations follow their success response, forbidden operations return 403, missing sign-in returns 401, and allowed roles requesting another scope receive 404 without a write
* **And** the UI hides forbidden links and disables forbidden actions, and never shows fields outside the permitted response scope

## Data Ownership & Isolation

Order management owns orders, lines and reservations. Staff manage orders. The online feature submits through the same order service. Picking and shipping update fulfillment through it. The API checks scope before returning or changing records.

## API Requirements

All listed roles require an active account. Manager access is across warehouses; all other staff roles are limited to workers.warehouseId. Purchasing clerk and dispatcher use the office clerk role. Customers use only Feature 17 routes. Fields not listed as input are rejected, including identity and role overrides. The server sets actor and timestamps.

Every endpoint below uses the same error shape `{"message":"Human-readable explanation."}`. Invalid input, unknown barcode, insufficient stock, or invalid workflow state returns `400`. Missing/expired sign-in returns `401`. A role forbidden from the operation returns `403` before record lookup. An allowed role requesting a missing or out-of-scope record returns `404`. Concurrent edit/claim or a reused operation reference with a different request returns `409`. An unexpected server failure returns `500` with a general error and rolls back writes. Collections contain only permitted records, even when a caller supplies another warehouse/customer filter. A matching committed operation reference returns its original result, with no repeated writes.

| Method | Endpoint | Allowed roles | Scope | Input or action | Success |
|--------|----------|------|------|-----------------|---------|
| `GET` | `/api/customer-orders` | Manager, office clerk | Assigned warehouse records only customer order records | customerId status filters | 200 · orders |
| `GET` | `/api/customer-orders/{id}` | Manager, office clerk | Assigned warehouse records only customer order records | view quantities and totals | 200 · order |
| `POST` | `/api/customer-orders` | Manager, office clerk | Assigned warehouse records only customer order records | customerId customerPoNumber lines | 201 · draft |
| `PATCH` | `/api/customer-orders/{id}` | Manager, office clerk | Assigned warehouse records only customer order records | changed draft fields | 200 · draft |
| `POST` | `/api/customer-orders/{id}/confirm` | Manager, office clerk | Assigned warehouse records only customer order records | check and reserve stock | 200 · order |
| `POST` | `/api/customer-orders/{id}/cancel` | Manager, office clerk | Assigned warehouse records only customer order records | line IDs and units | 200 · order |

Validation returns `400`. Missing sign-in returns `401` on protected routes. A role without the operation permission receives `403`. Missing or out-of-scope records return `404`.

Example for `POST /api/customer-orders`.

Request: `{"customerId":8,"customerPoNumber":"PO-23","lines":[{"itemId":3,"requestedUnits":6}]}`

Response: `{"id":15,"status":"draft","lines":[{"itemId":3,"requestedUnits":6,"reservedUnits":0,"unitPrice":"2.00","lineTotal":"12.00"}]}`

## Screen Requirements

Selection lists support search and status filtering, selecting a row, and opening its detail. Add opens an empty form. Save validates required fields and returns to the list; Cancel returns without saving. Deactivate retains history and checks references. Loading shows "Loading...", empty shows "No records to show.", and failed requests keep entered values with the API message. Actions are enabled only for the roles listed in the API table.

### View: Customer Orders

- Route: `/customer-orders`
- Fields: Customer, customer PO, SKU, units, price, reserved, unfilled, picked, shipped, cancelled, Store discount percent, Discounted unit price.
- Actions: Save draft, Confirm order, Cancel units.
- [Screen image](../docs/ui/customer-orders.png) · [Screen flow](../docs/ui/index.html#customer-orders)

### View: Customer Orders Selection

- Route: `/customer-orders-list`
- Fields: Search, Status.
- Actions: Select a row, Open, Add / start.
- [Screen image](../docs/ui/customer-orders-list.png) · [Screen flow](../docs/ui/index.html#customer-orders-list)

## Definition of Done

- [ ] Check the Gherkin acceptance scenarios and the edge case above.
- [ ] Verify access through the UI and direct API requests.
- [ ] Check that the screen fields and API results support SC-001.

## Out of Scope

- Returns of shipped goods.
