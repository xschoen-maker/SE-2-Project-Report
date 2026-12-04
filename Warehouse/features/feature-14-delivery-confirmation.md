# Feature: Delivery Confirmation

## Header

**Feature ID:** 14  
**Branch pattern:** feature/14-delivery-confirmation  
**Assignment branch:** design-final  
**Status:** Final design  
**Created:** 2026-10-09  
**Input:** Record actual store deliveries, recipient confirmation, and shortages or damage.  
**Depends on:** [Feature 1 - Worker Accounts and Access](feature-1-worker-accounts-and-access.md), [Feature 12 - Shipping Verification](feature-12-shipping-verification.md), [Feature 13 - Route and Dispatch Planning](feature-13-route-and-dispatch-planning.md)  
**Sources:** Bill_Of_Lading.docx: delivery date and received by; interview: count delivered products, note damage, and obtain a signature.  
**Design basis:** Original requirements are retained except for the explicit final rules and linked feedback changes below.

## User Stories

### US-14.1: Record a completed delivery
**As a** driver  
**I want to** record what the store received and who accepted it  
**So that** the office has proof of delivery

**Priority:** P1  
**Independent test:** Confirm 12 delivered units with recipient name and time.  
**Acceptance scenarios:** See US-14.1 under Gherkin AC.

### US-14.2: Record damage or a shortage
**As a** driver  
**I want to** note differences between shipped and accepted goods  
**So that** the manager can investigate lost or damaged products

**Priority:** P1  
**Independent test:** Record 10 accepted and 2 damaged from a 12-unit shipment.  
**Acceptance scenarios:** See US-14.2 under Gherkin AC.

### US-14.3: Record a failed delivery
**As a** driver  
**I want to** record why a store could not receive its order  
**So that** dispatch knows which goods still need a decision

**Priority:** P1  
**Independent test:** Mark a delivery failed when the store is closed.  
**Acceptance scenarios:** See US-14.3 under Gherkin AC.

## Functional Requirements

- **FR-001**: Delivery records MUST link a departed shipment, run stop, driver, delivery time, and recipient confirmation when accepted.
- **FR-002**: Every line MUST distinguish accepted, damaged, short or missing, and rejected or undelivered units.
- **FR-003**: The total accounted units on a line MUST equal shipped units; unexplained differences MUST be rejected.
- **FR-004**: Damage, shortage, rejection, and failure MUST require a note.
- **FR-005**: A successful delivery MUST save the recipient name and confirmation using the agreed signature method.
- **FR-006**: Failed deliveries MUST remain undelivered and visible to dispatch.
- **FR-007**: Delivery confirmation MUST NOT deduct warehouse stock again after shipment departure.
- **FR-008**: Goods reported as returning MUST remain outside warehouse on-hand until an authorized return receipt confirms their arrival and condition.
- **FR-009**: Corrections MUST preserve the earlier delivery record and who changed it.

- **FR-010:** Drivers MUST record outcomes only for shipments on their assigned departed run. Managers may append corrections with a reason. Office and shipping clerks may read delivery status for their warehouse. Customer views MUST exclude driver contact details, other stops, and internal notes.

## Assumptions

- The draft captures recipient name and a confirmation field. The signature method is open.

## Edge Cases

- Outcome quantities do not add up to shipped units. Reject the record and identify the line with the difference.

## Success Criteria

- **SC-001** · A complete confirmation records all shipped units and preserves on-hand already updated at departure.

## Key Entities

- **DeliveryConfirmation**: outcome of a store visit for a shipment.
- **DeliveryLine**: accepted quantity and discrepancies.
- **RecipientConfirmation**: name and agreed proof of receipt.

## Initial Data Model

### deliveryConfirmations

| Field | Type | Rules |
|-------|------|-------|
| id | INTEGER PK | Unique confirmation ID |
| shipmentId | INTEGER FK | References shipments.id |
| stopId | INTEGER FK | References deliveryStops.id |
| driverId | INTEGER FK | References workers.id |
| deliveredAt | DATETIME | Actual attempt time |
| recipientName | STRING | Required for accepted delivery |
| confirmationReference | STRING | Recipient confirmation; exact signature format to confirm |
| outcome | ENUM | delivered, discrepancies, failed |
| note | TEXT | Required when outcome is not delivered |

### deliveryLines

| Field | Type | Rules |
|-------|------|-------|
| id | INTEGER PK | Unique line ID |
| confirmationId | INTEGER FK | References deliveryConfirmations.id |
| shipmentLineId | INTEGER FK | References shipmentLines.id |
| acceptedUnits, damagedUnits, missingUnits, undeliveredUnits | INTEGER | Nonnegative; sum equals shipped units |
| note | TEXT | Required for a discrepancy |

## Gherkin AC

### US-14.1 - Record a completed delivery

#### Scenario: Record a completed delivery
* **Given** a departed shipment contains 12 units
* **When** the driver records 12 accepted units, the delivery time, recipient name, and confirmation
* **Then** the shipment is marked delivered with that record

### US-14.2 - Record damage or a shortage

#### Scenario: Record damage or a shortage
* **Given** a shipment contains 12 units
* **When** the driver records 10 accepted units and 2 damaged units with a note
* **Then** the delivery shows the difference and retains the damage note

#### Scenario: Reject unexplained delivery quantities
* **Given** a shipment line has 12 units
* **When** the driver saves 10 accepted units and leaves the other quantities zero
* **Then** the system requests an explanation for the remaining 2 units

### US-14.3 - Record a failed delivery

#### Scenario: Record a failed delivery
* **Given** a truck arrives at a closed store
* **When** the driver records a failed delivery with a reason
* **Then** the shipment remains undelivered and is flagged for office follow-up

### Scenario: Enforce Feature 14 role and record scope
* **Given** each allowed and forbidden role from this feature's API table and two records in different warehouse/customer/assignment scopes
* **When** each role opens the screen, invokes every listed action, and calls every listed API directly
* **Then** permitted in-scope operations follow their success response, forbidden operations return 403, missing sign-in returns 401, and allowed roles requesting another scope receive 404 without a write
* **And** the UI hides forbidden links and disables forbidden actions, and never shows fields outside the permitted response scope

## Data Ownership & Isolation

Delivery owns delivery records and corrections. Drivers record outcomes for assigned stops. Dispatch reads exceptions. Shipping owns shipment state, and stock remains with Feature 5. The API checks scope before returning or changing records.

## API Requirements

All listed roles require an active account. Manager access is across warehouses; all other staff roles are limited to workers.warehouseId. Purchasing clerk and dispatcher use the office clerk role. Customers use only Feature 17 routes. Fields not listed as input are rejected, including identity and role overrides. The server sets actor and timestamps.

Every endpoint below uses the same error shape `{"message":"Human-readable explanation."}`. Invalid input, unknown barcode, insufficient stock, or invalid workflow state returns `400`. Missing/expired sign-in returns `401`. A role forbidden from the operation returns `403` before record lookup. An allowed role requesting a missing or out-of-scope record returns `404`. Concurrent edit/claim or a reused operation reference with a different request returns `409`. An unexpected server failure returns `500` with a general error and rolls back writes. Collections contain only permitted records, even when a caller supplies another warehouse/customer filter. A matching committed operation reference returns its original result, with no repeated writes.

| Method | Endpoint | Allowed roles | Scope | Input or action | Success |
|--------|----------|------|------|-----------------|---------|
| `GET` | `/api/delivery-confirmations` | Manager, office clerk, shipping clerk, driver | Driver only own assigned departed run; staff warehouse outcomes | shipmentId or runId filters | 200 · records |
| `POST` | `/api/delivery-confirmations` | Manager, driver | Driver only own assigned departed run; staff warehouse outcomes | shipmentId stopId lines outcome recipientName confirmation notes | 201 · record |
| `POST` | `/api/delivery-confirmations/{id}/corrections` | Manager | Driver only own assigned departed run; staff warehouse outcomes | corrected outcomes reason | 201 · correction |

Validation returns `400`. Missing sign-in returns `401` on protected routes. A role without the operation permission receives `403`. Missing or out-of-scope records return `404`. Error example: `{"message":"The delivery quantities do not match the shipment."}`.

Example for `POST /api/delivery-confirmations`.

Request: `{"shipmentId":17,"stopId":5,"lines":[{"shipmentLineId":8,"acceptedUnits":6,"damagedUnits":0,"missingUnits":0,"undeliveredUnits":0}],"recipientName":"Pat Lee","confirmation":"Accepted"}`

Response: `{"id":31,"shipmentId":17,"stopId":5,"recipientName":"Pat Lee"}`

## Screen Requirements

Selection lists support search and status filtering, selecting a row, and opening its detail. Add opens an empty form. Save validates required fields and returns to the list; Cancel returns without saving. Deactivate retains history and checks references. Loading shows "Loading...", empty shows "No records to show.", and failed requests keep entered values with the API message. Actions are enabled only for the roles listed in the API table.

### View: Delivery Confirmation

- Route: `/delivery-confirmation`
- Fields: Stop, shipment, accepted, damaged, missing and rejected units, recipient, confirmation, notes.
- Actions: Record delivery, Report failed delivery, Save correction.
- [Screen image](../docs/ui/delivery-confirmation.png) · [Screen flow](../docs/ui/index.html#delivery-confirmation)

### View: Delivery Confirmation Selection

- Route: `/delivery-confirmation-list`
- Fields: Search, Status.
- Actions: Select a row, Open, Add / start.
- [Screen image](../docs/ui/delivery-confirmation-list.png) · [Screen flow](../docs/ui/index.html#delivery-confirmation-list)

## Definition of Done

- [ ] Check the Gherkin acceptance scenarios and the edge case above.
- [ ] Verify access through the UI and direct API requests.
- [ ] Check that the screen fields and API results support SC-001.

## Out of Scope

- Automatic return receipt and signature hardware integration.
