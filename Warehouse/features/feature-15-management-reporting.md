# Feature: Management Reporting

## Header

**Feature ID:** 15  
**Branch pattern:** feature/15-management-reporting  
**Assignment branch:** design-final  
**Status:** Final design  
**Created:** 2026-10-09  
**Input:** Show stockouts, supplier shortages, delivery differences, and monthly shipment quantities.  
**Depends on:** [Feature 1 - Worker Accounts and Access](feature-1-worker-accounts-and-access.md), [Feature 5 - Inventory Control](feature-5-inventory-control.md), [Feature 7 - Supplier Order Management](feature-7-supplier-order-management.md), [Feature 8 - Supplier Receiving](feature-8-supplier-receiving.md), [Feature 10 - Customer Order Management](feature-10-customer-order-management.md), [Feature 12 - Shipping Verification](feature-12-shipping-verification.md), [Feature 14 - Delivery Confirmation](feature-14-delivery-confirmation.md)  
**Sources:** Presentation slide 5: out-of-stock items, suppliers that do not ship ordered products, deliveries that do not match shipments, monthly shipped quantities.  
**Design basis:** Original requirements are retained except for the explicit final rules and linked feedback changes below.

## User Stories

### US-15.1: Review stockouts
**As a** manager  
**I want to** see which products ran out and when  
**So that** I can improve purchasing decisions

**Priority:** P1  
**Independent test:** Show zero usable stock separately from stock fully reserved.  
**Acceptance scenarios:** See US-15.1 under Gherkin AC.

### US-15.2: Review supplier shortages
**As a** manager  
**I want to** compare ordered, accepted, cancelled, and outstanding units  
**So that** I can follow up with suppliers that sent too little

**Priority:** P1  
**Independent test:** Compare 48 ordered units with 30 accepted units.  
**Acceptance scenarios:** See US-15.2 under Gherkin AC.

### US-15.3: Review delivery differences
**As a** manager  
**I want to** compare shipped quantities with what each store accepted  
**So that** I can investigate damage and missing goods

**Priority:** P1  
**Independent test:** Compare 12 shipped units with 10 accepted and 2 damaged.  
**Acceptance scenarios:** See US-15.3 under Gherkin AC.

### US-15.4: Review monthly shipped quantities
**As a** manager  
**I want to** see the units shipped per item during a month  
**So that** I know which products move most often

**Priority:** P1  
**Independent test:** Report one 24-unit departed shipment and exclude a draft shipment.  
**Acceptance scenarios:** See US-15.4 under Gherkin AC.

## Functional Requirements

- **FR-001**: Reports MUST allow a date range and relevant item, warehouse, supplier, or customer filters.
- **FR-002**: Physical stockout and zero available-to-order MUST be reported separately with their definition shown.
- **FR-003**: Inventory history MUST support identifying when an item reached zero; current balances alone MUST NOT be treated as historical evidence.
- **FR-004**: Supplier reports MUST distinguish outstanding, overdue, damaged, accepted, and cancelled units.
- **FR-005**: Overdue status MUST use the order's agreed expected date or configured lead time, not label every outstanding order late.
- **FR-006**: Delivery reports MUST compare departed shipment quantities with saved delivery outcomes and notes.
- **FR-007**: Monthly shipment totals MUST sum actual departed units by item and departure date, excluding drafts and duplicate processing.
- **FR-008**: Reports MUST show unit quantities and state when a value is shown as cases.
- **FR-009**: Reports MUST be restricted to authorized managers and MUST not expose supplier cost to customers.
- **FR-010**: Invalid date ranges MUST be rejected and empty results MUST show zero values or an empty result message.

- **FR-011:** An order-book report MUST list active SKU, department, description, case size and customer selling price, filter by department, and offer a printable view. Customers MUST obtain only their own discounted order book through Feature 17. Manager reports MUST keep supplier costs private.

## Assumptions

- Reports use recorded transactions and show quantities in units unless labeled as cases.

## Edge Cases

- The end date is earlier than the start date. Reject the range and prompt for valid dates.

## Success Criteria

- **SC-001** · The stockout report distinguishes physical stockouts from zero availability. Monthly shipment totals count departed units once.

## Key Entities

- **Report**: calculated view of saved transactions, not a replacement for them.
- **StockoutInterval**: period derived from stock movement history.
- **SupplierShortage and DeliveryDifference**: comparisons using linked order, shipment, and receipt records.

## Initial Data Model

### calculatedReports

| Field | Type | Rules |
|-------|------|-------|
| itemId, warehouseId | INTEGER | Filters or grouping keys from existing records |
| usableOnHand, availableToOrder | INTEGER | Separate current stock measures |
| stockoutStartedAt, stockoutEndedAt | DATETIME | Derived from stock movement history |
| orderedUnits, acceptedUnits, cancelledUnits, outstandingUnits | INTEGER | Supplier order totals |
| shippedUnits, deliveredUnits, discrepancyUnits | INTEGER | Shipment and delivery comparisons |
| monthlyShippedUnits | INTEGER | Departed units grouped by item and report month |

## Gherkin AC

### US-15.1 - Review stockouts

#### Scenario: Review stockouts
* **Given** one item has no usable stock and another has usable stock entirely reserved
* **When** the manager opens stockout reporting
* **Then** physical stockouts and zero available-to-order stock are identified separately

### US-15.2 - Review supplier shortages

#### Scenario: Review supplier shortages
* **Given** a supplier order has 48 ordered and 30 accepted units with no cancellation
* **When** the manager opens supplier order reporting
* **Then** 18 outstanding units are shown; an order not yet due is not labeled overdue

### US-15.3 - Review delivery differences

#### Scenario: Review delivery differences
* **Given** a delivery records 12 shipped, 10 accepted, and 2 damaged units
* **When** the manager runs the delivery discrepancy report
* **Then** the 2 damaged units and their note are shown

### US-15.4 - Review monthly shipped quantities

#### Scenario: Review monthly shipped quantities
* **Given** a month contains one departed shipment of 24 units and a draft shipment of 12 units for the same SKU
* **When** the manager runs the month's shipment report
* **Then** the item shows 24 shipped units, and the draft shipment is excluded

#### Scenario: Handle a month with no shipments
* **Given** no shipments departed during a selected month
* **When** the manager runs the monthly report
* **Then** no-shipment results are shown without invented quantities

### Scenario: Enforce Feature 15 role and record scope
* **Given** each allowed and forbidden role from this feature's API table and two records in different warehouse/customer/assignment scopes
* **When** each role opens the screen, invokes every listed action, and calls every listed API directly
* **Then** permitted in-scope operations follow their success response, forbidden operations return 403, missing sign-in returns 401, and allowed roles requesting another scope receive 404 without a write
* **And** the UI hides forbidden links and disables forbidden actions, and never shows fields outside the permitted response scope

## Data Ownership & Isolation

Reporting reads inventory history, purchasing, shipments and delivery outcomes. Managers can see results. The original features own the records. The API checks scope before returning or changing records.

## API Requirements

All listed roles require an active account. Manager access is across warehouses; all other staff roles are limited to workers.warehouseId. Purchasing clerk and dispatcher use the office clerk role. Customers use only Feature 17 routes. Fields not listed as input are rejected, including identity and role overrides. The server sets actor and timestamps.

Every endpoint below uses the same error shape `{"message":"Human-readable explanation."}`. Invalid input, unknown barcode, insufficient stock, or invalid workflow state returns `400`. Missing/expired sign-in returns `401`. A role forbidden from the operation returns `403` before record lookup. An allowed role requesting a missing or out-of-scope record returns `404`. Concurrent edit/claim or a reused operation reference with a different request returns `409`. An unexpected server failure returns `500` with a general error and rolls back writes. Collections contain only permitted records, even when a caller supplies another warehouse/customer filter. A matching committed operation reference returns its original result, with no repeated writes.

| Method | Endpoint | Allowed roles | Scope | Input or action | Success |
|--------|----------|------|------|-----------------|---------|
| `GET` | `/api/reports/{type}` | Manager | Assigned warehouse records only management aggregates | startDate endDate warehouseId itemId supplierId customerId filters as applicable | 200 · rows totals units |

Validation returns `400`. Missing sign-in returns `401` on protected routes. A role without the operation permission receives `403`. Missing or out-of-scope records return `404`. Error example: `{"message":"Enter a valid date range."}`.

Example for `GET /api/reports/monthly-shipments?startDate=2026-11-01&endDate=2026-11-30`.

Response: `{"rows":[{"itemId":3,"departedUnits":6}],"total":6,"units":"individual units"}`

## Screen Requirements

Selection lists support search and status filtering, selecting a row, and opening its detail. Add opens an empty form. Save validates required fields and returns to the list; Cancel returns without saving. Deactivate retains history and checks references. Loading shows "Loading...", empty shows "No records to show.", and failed requests keep entered values with the API message. Actions are enabled only for the roles listed in the API table.

### View: Management Reports

- Route: `/management-reports`
- Fields: Report type, date range, warehouse, SKU, supplier, customer.
- Actions: Run report.
- [Screen image](../docs/ui/management-reports.png) · [Screen flow](../docs/ui/index.html#management-reports)

## Definition of Done

- [ ] Check the Gherkin acceptance scenarios and the edge case above.
- [ ] Verify access through the UI and direct API requests.
- [ ] Check that the screen fields and API results support SC-001.

## Out of Scope

- Scheduled exports and business intelligence dashboards.
