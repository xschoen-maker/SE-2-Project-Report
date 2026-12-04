# Feature: Shipping Verification

## Header

**Feature ID:** 12  
**Branch pattern:** feature/12-shipping-verification  
**Assignment branch:** design-final  
**Status:** Final design  
**Created:** 2026-10-09  
**Input:** Verify picked orders, prepare shipping documents, and record shipment departure.  
**Depends on:** [Feature 1 - Worker Accounts and Access](feature-1-worker-accounts-and-access.md), [Feature 19 - Warehouse Management](feature-19-warehouse-management.md), [Feature 5 - Inventory Control](feature-5-inventory-control.md), [Feature 10 - Customer Order Management](feature-10-customer-order-management.md), [Feature 11 - Order Picking](feature-11-order-picking.md)  
**Sources:** Presentation slide 5: Ship Orders to Customers; interview: shipping clerks verify, wrap, manifest, and hand goods to drivers; Bill_Of_Lading.docx.  
**Design basis:** Original requirements are retained except for the explicit final rules and linked feedback changes below.

## User Stories

### US-12.1: Verify picked goods
**As a** shipping clerk  
**I want to** compare the tub contents with the order  
**So that** wrong quantities do not go out unnoticed

**Priority:** P1  
**Independent test:** Verify a tub containing 10 of 12 requested units.  
**Acceptance scenarios:** See US-12.1 under Gherkin AC.

### US-12.2: Prepare a shipment
**As a** shipping clerk  
**I want to** prepare a bill of lading for verified quantities  
**So that** the driver and store have the same shipment details

**Priority:** P1  
**Independent test:** Create a bill of lading for a verified order.  
**Acceptance scenarios:** See US-12.2 under Gherkin AC.

### US-12.3: Record departure
**As a** shipping clerk  
**I want to** record when verified goods leave the warehouse  
**So that** stock and order progress reflect what was shipped

**Priority:** P1  
**Independent test:** Depart a 10-unit shipment and check stock and reservations.  
**Acceptance scenarios:** See US-12.3 under Gherkin AC.

## Functional Requirements

- **FR-001**: Shipping verification MUST compare actual picked units with the customer order and show differences.
- **FR-002**: Shipment lines MUST contain only verified picked quantities and MUST NOT exceed unshipped order commitments.
- **FR-003**: Partial shipment MUST keep the unsupplied remainder visible and require an authorized approval.
- **FR-004**: A bill of lading MUST save sender and receiver addresses, customer number, customer PO reference, shipping date, driver when assigned, SKU, description, quantity, saved price, and totals.
- **FR-005**: Document fields MUST be snapshots so later contact or price changes do not rewrite a shipped document.
- **FR-006**: Preparing or verifying a shipment MUST NOT deduct physical stock.
- **FR-007**: Confirming departure MUST deduct usable stock and release the matching reservation exactly once.
- **FR-008**: Departure MUST require a verified shipment assigned to a delivery run from Feature 13.
- **FR-009**: A shipment MUST show draft, verified, departed, and delivered states; delivery updates come from Feature 14.
- **FR-010**: A failed or repeated departure action MUST NOT leave stock and order totals partly updated.

- **FR-011:** Only a manager MUST approve a partial shipment. Save manager account, time, reason, order-line IDs and approved quantities. Shipping clerks MUST NOT self-approve by supplying an approval flag. Changes to verified quantities MUST invalidate approval.

- **FR-012:** Unshipped quantities MUST remain open and visible after a partial departure. Each later shipment MUST be created and verified separately and pass its own partial approval check against the current unshipped order quantity. Departing a shipment MUST never mark a remaining quantity shipped or cancel it implicitly.

## Assumptions

- The shipment leaves stock only when departure is confirmed.

## Edge Cases

- A departure is attempted without a delivery run. Block the departure before deducting stock or releasing reservations.

## Success Criteria

- **SC-001** · Verified units match the loaded shipment, and a repeated departure leaves quantities correct.

## Key Entities

- **Shipment**: verified goods leaving for a customer.
- **ShipmentLine**: actual quantities and document values.
- **BillOfLading**: saved shipment document using the supplied form.

## Initial Data Model

### shipments

| Field | Type | Rules |
|-------|------|-------|
| id | INTEGER PK | Unique shipment ID |
| shipmentNumber | STRING | Required; unique |
| customerOrderId | INTEGER FK | References customerOrders.id |
| deliveryRunId | INTEGER FK | Required before departure; references deliveryRuns.id |
| status | ENUM | draft, verified, departed, delivered |
| verifiedById | INTEGER FK | References userAccounts.id |
| verifiedAt, departedAt | DATETIME | Set at corresponding steps |

### shipmentLines

| Field | Type | Rules |
|-------|------|-------|
| id | INTEGER PK | Unique line ID |
| shipmentId | INTEGER FK | References shipments.id |
| orderLineId | INTEGER FK | References customerOrderLines.id |
| quantityUnits | INTEGER | Positive verified quantity |
| sku, description | STRING | Saved document values |
| unitPrice | DECIMAL(12,2) | Saved order price |

### billsOfLading

| Field | Type | Rules |
|-------|------|-------|
| id | INTEGER PK | Unique document ID |
| shipmentId | INTEGER FK | References shipments.id |
| senderName, senderAddress, receiverName, receiverAddress | STRING | Required snapshots |
| customerNumber, poNumber | STRING | Saved customer and PO references |
| driverName | STRING | Saved when assigned |
| shippingDate | DATE | Required for departure |

### partialShipmentApprovals

| Field | Type | Rules |
|---|---|---|
| id | INTEGER PK | Unique |
| shipmentId | INTEGER FK | shipments.id |
| approvedById | INTEGER FK | Manager userAccounts.id, server assigned |
| approvedAt | DATETIME | Server assigned |
| reason | TEXT | Required |
| approvedLines | JSON | Exact orderLineId and quantityUnits snapshot |
| invalidatedAt | DATETIME | Set if shipment changes |

## Gherkin AC

### US-12.1 - Verify picked goods

#### Scenario: Verify picked goods
* **Given** an order requests 12 units and the tub contains 10 picked units
* **When** the clerk checks the tub
* **Then** the two-unit difference is shown and the clerk cannot silently verify 12

### US-12.2 - Prepare a shipment

#### Scenario: Prepare a shipment
* **Given** an order's quantities have been verified
* **When** the clerk prepares its shipment document
* **Then** the document shows company and store addresses, customer and PO references, SKU, quantities, prices, and totals

### US-12.3 - Record departure

#### Scenario: Record departure
* **Given** 10 units are verified and reserved for a shipment
* **When** the clerk confirms departure
* **Then** on-hand and its reservation decrease by 10 and the shipment records its departure time

#### Scenario: Do not deduct a shipment twice
* **Given** a 10-unit shipment has already departed
* **When** the clerk repeats the departure action
* **Then** stock and reservations are not deducted again

### Scenario: Deny clerk approval
* **Given** 12 units remain on an order and 10 are verified
* **When** a shipping clerk posts partial approval
* **Then** 403 is returned and departure remains blocked

### Scenario: Keep remainder explicit
* **Given** a manager approves and shipping departs 10 of 12 units
* **When** staff view the order
* **Then** 2 units remain open; a later shipment requires new verification and approval if still partial

### Scenario: Invalidate old approval
* **Given** 10 units were approved
* **When** the verified shipment is changed to 8 units
* **Then** approval is invalidated and departure returns 400 until a manager approves the new snapshot

### Scenario: Enforce Feature 12 role and record scope
* **Given** each allowed and forbidden role from this feature's API table and two records in different warehouse/customer/assignment scopes
* **When** each role opens the screen, invokes every listed action, and calls every listed API directly
* **Then** permitted in-scope operations follow their success response, forbidden operations return 403, missing sign-in returns 401, and allowed roles requesting another scope receive 404 without a write
* **And** the UI hides forbidden links and disables forbidden actions, and never shows fields outside the permitted response scope

## Data Ownership & Isolation

Shipping owns shipments, lines and bills of lading. Dispatch assigns shipments to runs. Departure updates stock and reservations together. Delivery records the final outcome. The API checks scope before returning or changing records.

## API Requirements

All listed roles require an active account. Manager access is across warehouses; all other staff roles are limited to workers.warehouseId. Purchasing clerk and dispatcher use the office clerk role. Customers use only Feature 17 routes. Fields not listed as input are rejected, including identity and role overrides. The server sets actor and timestamps.

Every endpoint below uses the same error shape `{"message":"Human-readable explanation."}`. Invalid input, unknown barcode, insufficient stock, or invalid workflow state returns `400`. Missing/expired sign-in returns `401`. A role forbidden from the operation returns `403` before record lookup. An allowed role requesting a missing or out-of-scope record returns `404`. Concurrent edit/claim or a reused operation reference with a different request returns `409`. An unexpected server failure returns `500` with a general error and rolls back writes. Collections contain only permitted records, even when a caller supplies another warehouse/customer filter. A matching committed operation reference returns its original result, with no repeated writes.

| Method | Endpoint | Allowed roles | Scope | Input or action | Success |
|--------|----------|------|------|-----------------|---------|
| `GET` | `/api/shipments` | Manager, shipping clerk | Assigned warehouse records only shipments and BOL; no unrelated customer master data | orderId status filters | 200 · shipments |
| `POST` | `/api/shipments` | Manager, shipping clerk | Assigned warehouse records only shipments and BOL; no unrelated customer master data | orderId lines | 201 · draft shipment |
| `POST` | `/api/shipments/{id}/verify` | Manager, shipping clerk | Assigned warehouse records only shipments and BOL; no unrelated customer master data | verified lines; server checks saved manager approval before departure | 200 · shipment |
| `GET` | `/api/shipments/{id}/bill-of-lading` | Manager, shipping clerk | Assigned warehouse records only shipments and BOL; no unrelated customer master data | view saved shipping document | 200 · bill |
| `POST` | `/api/shipments/{id}/depart` | Manager, shipping clerk | Assigned warehouse records only shipments and BOL; no unrelated customer master data | reference | 200 · shipment |

Validation returns `400`. Missing sign-in returns `401` on protected routes. A role without the operation permission receives `403`. Missing or out-of-scope records return `404`. Error example: `{"message":"Assign the shipment to a delivery run before departure."}`.

Example for `POST /api/shipments/{id}/depart`.

Request: `{"reference":"departure-17"}`

Response: `{"id":17,"status":"departed","reference":"departure-17"}`

| Method | Endpoint | Allowed roles | Scope | Input or action | Success |
|---|---|---|---|---|---|
| POST | `/api/shipments/{id}/partial-approval` | Manager | Assigned warehouse records only shipments and BOL; no unrelated customer master data | reason approved lines | 201 manager approval |

## Screen Requirements

Selection lists support search and status filtering, selecting a row, and opening its detail. Add opens an empty form. Save validates required fields and returns to the list; Cancel returns without saving. Deactivate retains history and checks references. Loading shows "Loading...", empty shows "No records to show.", and failed requests keep entered values with the API message. Actions are enabled only for the roles listed in the API table.

### View: Shipping

- Route: `/shipping`
- Fields: Order, picked units, verified units, difference, partial approval, bill of lading, assigned run, Approving manager (read only), Approved at (read only), Reason, Unshipped remainder.
- Actions: Verify shipment, View bill of lading, Confirm departure, Request approval, Approve partial shipment.
- [Screen image](../docs/ui/shipping.png) · [Screen flow](../docs/ui/index.html#shipping)

### View: Shipping Verification Scan

- Route: `/shipping-scan`
- Fields: Shipment, Tub scan, Item or case UPC, Verified units, Manager approval reason.
- Actions: Confirm scan, Request approval, Approve partial shipment, Verify shipment, Confirm departure.
- [Screen image](../docs/ui/shipping-scan.png) · [Screen flow](../docs/ui/index.html#shipping-scan)

### View: Shipping Selection

- Route: `/shipping-list`
- Fields: Search, Status.
- Actions: Select a row, Open, Add / start.
- [Screen image](../docs/ui/shipping-list.png) · [Screen flow](../docs/ui/index.html#shipping-list)

## Definition of Done

- [ ] Check the Gherkin acceptance scenarios and the edge case above.
- [ ] Verify access through the UI and direct API requests.
- [ ] Check that the screen fields and API results support SC-001.

## Out of Scope

- Carrier label integration.
