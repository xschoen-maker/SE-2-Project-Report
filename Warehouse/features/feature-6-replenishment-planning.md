# Feature: Replenishment Planning

## Header

**Feature ID:** 6  
**Branch pattern:** feature/6-replenishment-planning  
**Assignment branch:** design-final  
**Status:** Final design  
**Created:** 2026-10-09  
**Input:** Suggest whole-case purchases using minimum stock, maximum stock, and goods already on order.  
**Depends on:** [Feature 3 - Item Catalog Management](feature-3-item-catalog-management.md), [Feature 4 - Supplier Management](feature-4-supplier-management.md), [Feature 5 - Inventory Control](feature-5-inventory-control.md)  
**Sources:** Interview: minimum, maximum, case rounding, and on-order stock; Inventory.xlsx column O formula IF(K< L,(M-K-N)/H,0).  
**Design basis:** Original requirements are retained except for the explicit final rules and linked feedback changes below.

## User Stories

### US-6.1: Set reorder limits
**As a** manager  
**I want to** set minimum and maximum stock for each item  
**So that** purchasing has a clear target

**Priority:** P1  
**Independent test:** Save minimum 15 and maximum 50 for an item.  
**Acceptance scenarios:** See US-6.1 under Gherkin AC.

### US-6.2: Calculate whole-case orders
**As a** purchasing clerk  
**I want to** see the case quantity needed when stock is low  
**So that** I can restock without calculating every item by hand

**Priority:** P1  
**Independent test:** Calculate a purchase for 10 on hand, zero on order, maximum 50, and case size 12.  
**Acceptance scenarios:** See US-6.2 under Gherkin AC.

### US-6.3: Allow for stock on order
**As a** purchasing clerk  
**I want to** subtract outstanding supplier quantities from the purchase suggestion  
**So that** I do not buy the same shortage twice

**Priority:** P1  
**Independent test:** Calculate with 10 on hand and 12 already on order.  
**Acceptance scenarios:** See US-6.3 under Gherkin AC.

## Functional Requirements

- **FR-001**: Reorder settings MUST be stored per item and warehouse with minimum greater than or equal to zero and maximum greater than or equal to minimum.
- **FR-002**: The draft rule MUST return zero suggested cases when usable on-hand is at or above the minimum.
- **FR-003**: When on-hand is below minimum, the unit shortage MUST equal max(0, maximum - usableOnHand - outstandingOnOrder).
- **FR-004**: Suggested cases MUST equal ceiling(unitShortage / supplierCaseSize); suggested units MUST equal cases multiplied by case size.
- **FR-005**: Outstanding on-order MUST include only submitted supplier order quantities still awaiting receipt; draft and cancelled quantities MUST be excluded.
- **FR-006**: A submitted order already in transit MUST be counted once, and received quantities MUST move from on-order to on-hand without increasing their combined total.
- **FR-007**: Case size MUST be positive; invalid or missing settings MUST show an error rather than produce an order.
- **FR-008**: Suggestions MUST show on-hand, on-order, minimum, maximum, case size, cases, units, supplier, and estimated case cost.
- **FR-009**: Case rounding MAY place projected stock above the maximum; the result MUST show that quantity.
- **FR-010**: Manual suggestions MUST require clerk review. Feature 18 owns manager-enabled automatic submission using these same calculations.

- **FR-011:** Managers MUST be able to preview min/max from a selected complete history period. Average daily shipped units = departed units / calendar days in the period, including zero-sale days. Proposed minimum = ceiling(average * supplier lead days); maximum = ceiling(average * (lead days + review days)). Review days MUST be positive. Applying requires manager confirmation; a period without shipment history MUST preserve existing limits.

## Assumptions

- The planner uses usable on-hand and the outstanding portion of submitted purchase orders.

## Edge Cases

- Stock is below minimum but outstanding units cover the shortage. Show a suggestion of zero cases.

## Success Criteria

- **SC-001** · Suggested cases round up by saved supplier case size, and the projected amount is visible.

## Key Entities

- **ReorderSetting**: item minimum and maximum within a warehouse.
- **OutstandingOnOrder**: remaining units on submitted supplier orders from Feature 7.
- **PurchaseSuggestion**: calculated values; not a posted inventory change.

## Initial Data Model

### reorderSettings

| Field | Type | Rules |
|-------|------|-------|
| id | INTEGER PK | Unique setting ID |
| itemId | INTEGER FK | References items.id |
| warehouseId | INTEGER FK | References warehouses.id |
| minimumUnits | INTEGER | Nonnegative |
| maximumUnits | INTEGER | At least minimumUnits |
| supplierItemId | INTEGER FK | References chosen supplierItems.id |

### calculatedSuggestions

| Field | Type | Rules |
|-------|------|-------|
| usableOnHand, outstandingOnOrder | INTEGER | Current units for item and warehouse |
| shortageUnits | INTEGER | max(0, maximum - onHand - onOrder) |
| suggestedCases | INTEGER | Rounded up to whole cases |
| suggestedUnits | INTEGER | suggestedCases multiplied by supplier case size |
| estimatedCost | DECIMAL(12,2) | suggestedCases multiplied by supplier case cost |

## Gherkin AC

### US-6.1 - Set reorder limits

#### Scenario: Set reorder limits
* **Given** an item has a valid case size
* **When** the manager saves minimum 15 and maximum 50
* **Then** the limits are saved for that item and warehouse

### US-6.2 - Calculate whole-case orders

#### Scenario: Calculate whole-case orders
* **Given** on-hand is 10, minimum is 15, maximum is 50, on-order is 0, and case size is 12
* **When** the clerk runs replenishment planning
* **Then** the suggestion is 4 cases, or 48 units; the projected quantity is 58 after case rounding

#### Scenario: Do not reorder at the minimum
* **Given** on-hand is 15 and minimum is 15
* **When** the clerk calculates replenishment
* **Then** suggested cases are zero

#### Scenario: Round the spreadsheet example to whole cases
* **Given** SKU 240 has 150 on hand, minimum 200, maximum 300, zero on order, and case size 24
* **When** the clerk calculates replenishment
* **Then** the suggestion is 7 cases or 168 units rather than 6.25 cases

### US-6.3 - Allow for stock on order

#### Scenario: Allow for stock on order
* **Given** on-hand is 10, minimum is 15, maximum is 50, on-order is 12, and case size is 12
* **When** the clerk runs replenishment planning
* **Then** the suggestion is 3 cases, or 36 units, with a projected quantity of 58

#### Scenario: Do not reorder stock already covered
* **Given** on-hand is 10, minimum is 15, maximum is 50, and on-order is 48
* **When** the clerk calculates replenishment
* **Then** the suggestion is zero and never negative

### Scenario: Preview history-based limits
* **Given** 120 units shipped across 30 days, lead time 3 days and review interval 7 days
* **When** the manager previews recalculation
* **Then** minimum 12 and maximum 40 are proposed and saved settings remain unchanged until Apply

### Scenario: Enforce Feature 6 role and record scope
* **Given** each allowed and forbidden role from this feature's API table and two records in different warehouse/customer/assignment scopes
* **When** each role opens the screen, invokes every listed action, and calls every listed API directly
* **Then** permitted in-scope operations follow their success response, forbidden operations return 403, missing sign-in returns 401, and allowed roles requesting another scope receive 404 without a write
* **And** the UI hides forbidden links and disables forbidden actions, and never shows fields outside the permitted response scope

## Data Ownership & Isolation

Replenishment owns reorder settings and calculates suggestions from Features 4, 5 and 7. The clerk reviews suggestions before using Feature 7 to create a purchase order. The API checks scope before returning or changing records.

## API Requirements

All listed roles require an active account. Manager access is across warehouses; all other staff roles are limited to workers.warehouseId. Purchasing clerk and dispatcher use the office clerk role. Customers use only Feature 17 routes. Fields not listed as input are rejected, including identity and role overrides. The server sets actor and timestamps.

Every endpoint below uses the same error shape `{"message":"Human-readable explanation."}`. Invalid input, unknown barcode, insufficient stock, or invalid workflow state returns `400`. Missing/expired sign-in returns `401`. A role forbidden from the operation returns `403` before record lookup. An allowed role requesting a missing or out-of-scope record returns `404`. Concurrent edit/claim or a reused operation reference with a different request returns `409`. An unexpected server failure returns `500` with a general error and rolls back writes. Collections contain only permitted records, even when a caller supplies another warehouse/customer filter. A matching committed operation reference returns its original result, with no repeated writes.

| Method | Endpoint | Allowed roles | Scope | Input or action | Success |
|--------|----------|------|------|-----------------|---------|
| `GET` | `/api/replenishment/settings` | Manager, office clerk | Assigned warehouse records only and supplier cost | warehouseId filter | 200 · settings |
| `PUT` | `/api/replenishment/settings/{warehouseId}/{itemId}` | Manager | Assigned warehouse records only and supplier cost | minimumUnits maximumUnits supplierItemId | 200 · setting |
| `GET` | `/api/replenishment/suggestions` | Manager, office clerk | Assigned warehouse records only and supplier cost | warehouseId supplierId filters | 200 · suggestions |

Validation returns `400`. Missing sign-in returns `401` on protected routes. A role without the operation permission receives `403`. Missing or out-of-scope records return `404`.

Example for `PUT /api/replenishment/settings/{warehouseId}/{itemId}`.

Request: `{"minimumUnits":12,"maximumUnits":48}`

Response: `{"warehouseId":1,"itemId":3,"minimumUnits":12,"maximumUnits":48}`

| Method | Endpoint | Allowed roles | Scope | Input or action | Success |
|---|---|---|---|---|---|
| POST | `/api/replenishment/recalculate` | Manager | Assigned warehouse records only and supplier cost | warehouseId startDate endDate reviewDays apply=false or true | 200 preview or saved limits |

## Screen Requirements

Selection lists support search and status filtering, selecting a row, and opening its detail. Add opens an empty form. Save validates required fields and returns to the list; Cancel returns without saving. Deactivate retains history and checks references. Loading shows "Loading...", empty shows "No records to show.", and failed requests keep entered values with the API message. Actions are enabled only for the roles listed in the API table.

### View: Replenishment

- Route: `/replenishment`
- Fields: Warehouse, supplier, SKU, minimum, maximum, on-hand, on-order, suggested cases, estimated cost, History start, History end, Review days.
- Actions: Save settings, Review suggestions, Preview recalculation, Apply limits.
- [Screen image](../docs/ui/replenishment.png) · [Screen flow](../docs/ui/index.html#replenishment)

## Definition of Done

- [ ] Check the Gherkin acceptance scenarios and the edge case above.
- [ ] Verify access through the UI and direct API requests.
- [ ] Check that the screen fields and API results support SC-001.

## Out of Scope

- Automatic submission is specified separately in [Feature 18](feature-18-automatic-supplier-ordering.md).
