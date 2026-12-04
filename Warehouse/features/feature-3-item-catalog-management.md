# Feature: Item Catalog Management

## Header

**Feature ID:** 3  
**Branch pattern:** feature/3-item-catalog-management  
**Assignment branch:** design-final  
**Status:** Final design  
**Created:** 2026-10-09  
**Input:** Identify the products sold, their barcodes, case sizes, supplier costs, and selling prices.  
**Depends on:** [Feature 1 - Worker Accounts and Access](feature-1-worker-accounts-and-access.md)  
**Sources:** Inventory.xlsx: SKU, Item UPC, Case UPC, Description, Case Qty, Case Cost, Price; presentation slide 4: Items.  
**Design basis:** Original requirements are retained except for the explicit final rules and linked feedback changes below.

## User Stories

### US-3.1: Add an item
**As an** office clerk  
**I want to** add a product with its SKU, description, barcodes, and case size  
**So that** workers can identify it while ordering and handling stock

**Priority:** P1  
**Independent test:** Save SKU 240 with a case size of 24 and find it by barcode.  
**Acceptance scenarios:** See US-3.1 under Gherkin AC.

### US-3.2: Update prices and case details
**As an** office clerk  
**I want to** correct prices and case sizes  
**So that** new orders use current information

**Priority:** P1  
**Independent test:** Change a price and check that an earlier order keeps its saved price.  
**Acceptance scenarios:** See US-3.2 under Gherkin AC.

### US-3.3: Retire an item
**As a** manager  
**I want to** stop offering an item without losing its history  
**So that** old orders remain understandable

**Priority:** P2  
**Independent test:** Deactivate an item and check customer ordering and history.  
**Acceptance scenarios:** See US-3.3 under Gherkin AC.

## Functional Requirements

- **FR-001**: Every item MUST have a unique SKU, nonblank description, positive whole-number case size, selling price, and active status.
- **FR-002**: Item and case UPCs MUST be stored as text so leading zeros are kept.
- **FR-003**: Barcode values MUST be unique across the item catalog and identify whether they refer to an item or a case.
- **FR-004**: Scanning an item barcode MUST represent one unit; scanning a case barcode MUST use the item's case size.
- **FR-005**: Selling price and supplier case cost MUST be nonnegative currency amounts stored with exact decimal precision.
- **FR-006**: Supplier costs MUST be stored per item and supplier rather than guessed from the selling price.
- **FR-007**: Changes to prices, descriptions, and case sizes MUST NOT change historical order line snapshots.
- **FR-008**: Case sizes of zero or less MUST be rejected.
- **FR-009**: Items referenced by orders or stock history MUST NOT be permanently deleted; inactive status MUST be available.

- **FR-010:** Items MUST include a department label for order-book filtering and nonnegative unitWeightKg for manual truck load checks. A missing weight MUST be shown as unknown and MUST block loading until entered.

## Assumptions

- Case scans use the saved case size. Supplier-specific costs and pack sizes come from Feature 4.

## Edge Cases

- A UPC already belongs to a different item or case. Reject the duplicate and keep the original item.

## Success Criteria

- **SC-001** · An item scan returns one unit and a case scan returns the saved case size. Leading zeros are preserved.

## Key Entities

- **Item**: a product identified by SKU.
- **ItemBarcode**: item or case barcode for a product.
- **SupplierItem**: a supplier's case cost and case size for that item; owned in Feature 4.
- **OrderLine snapshot**: saved description, unit basis, case size, and price at ordering time.

## Initial Data Model

### items

| Field | Type | Rules |
|-------|------|-------|
| id | INTEGER PK | Unique item ID |
| sku | STRING | Required; unique |
| description | STRING | Required |
| caseSize | INTEGER | Required; greater than zero |
| department | STRING | Required category for order books |
| unitWeightKg | DECIMAL(10,3) | Positive for items shipped by truck |
| sellingPrice | DECIMAL(12,2) | Nonnegative price per unit in this draft |
| isActive | BOOLEAN | Defaults to true |

### itemBarcodes

| Field | Type | Rules |
|-------|------|-------|
| id | INTEGER PK | Unique barcode record |
| itemId | INTEGER FK | References items.id |
| value | STRING | Required; globally unique; preserve leading zeros |
| kind | ENUM | item or case |

## Gherkin AC

### US-3.1 - Add an item

#### Scenario: Add an item
* **Given** SKU 240 is not in the catalog
* **When** the clerk saves its description, item UPC, case UPC, case size 24, and selling price
* **Then** the item can be found by SKU and either barcode

#### Scenario: Reject a reused barcode
* **Given** barcode 073360709890 is assigned to one item
* **When** the clerk assigns it to another item
* **Then** the system rejects the duplicate barcode

### US-3.2 - Update prices and case details

#### Scenario: Update prices and case details
* **Given** an item has an earlier order and a current selling price
* **When** the clerk changes the selling price
* **Then** new orders use the new price and the earlier order price stays unchanged

#### Scenario: Reject an invalid case size
* **Given** an item has case size 24
* **When** the clerk changes its case size to zero
* **Then** the change is rejected and case size stays 24

### US-3.3 - Retire an item

#### Scenario: Retire an item
* **Given** an item appears on previous orders
* **When** the manager marks it inactive
* **Then** it is unavailable for new orders while previous orders still show it

### Scenario: Enforce Feature 3 role and record scope
* **Given** each allowed and forbidden role from this feature's API table and two records in different warehouse/customer/assignment scopes
* **When** each role opens the screen, invokes every listed action, and calls every listed API directly
* **Then** permitted in-scope operations follow their success response, forbidden operations return 403, missing sign-in returns 401, and allowed roles requesting another scope receive 404 without a write
* **And** the UI hides forbidden links and disables forbidden actions, and never shows fields outside the permitted response scope

## Data Ownership & Isolation

Authorized staff maintain items and barcodes. Customer views read the public catalog through Feature 17. Feature 4 owns supplier-specific cost and case size. The API checks scope before returning or changing records.

## API Requirements

All listed roles require an active account. Manager access is across warehouses; all other staff roles are limited to workers.warehouseId. Purchasing clerk and dispatcher use the office clerk role. Customers use only Feature 17 routes. Fields not listed as input are rejected, including identity and role overrides. The server sets actor and timestamps.

Every endpoint below uses the same error shape `{"message":"Human-readable explanation."}`. Invalid input, unknown barcode, insufficient stock, or invalid workflow state returns `400`. Missing/expired sign-in returns `401`. A role forbidden from the operation returns `403` before record lookup. An allowed role requesting a missing or out-of-scope record returns `404`. Concurrent edit/claim or a reused operation reference with a different request returns `409`. An unexpected server failure returns `500` with a general error and rolls back writes. Collections contain only permitted records, even when a caller supplies another warehouse/customer filter. A matching committed operation reference returns its original result, with no repeated writes.

| Method | Endpoint | Allowed roles | Scope | Input or action | Success |
|--------|----------|------|------|-----------------|---------|
| `GET` | `/api/items` | Manager, receiving worker, put-away worker, picker, shipping clerk, office clerk | Staff catalog; supplier cost only through Feature 4 | SKU or barcode filter | 200 · items and scan units |
| `POST` | `/api/items` | Manager, office clerk | Staff catalog; supplier cost only through Feature 4 | sku description sellingPrice caseSize itemUpc caseUpc | 201 · item |
| `PATCH` | `/api/items/{id}` | Manager, office clerk | Staff catalog; supplier cost only through Feature 4 | description sellingPrice caseSize itemUpc caseUpc active | 200 · item |

Validation returns `400`. Missing sign-in returns `401` on protected routes. A role without the operation permission receives `403`. Missing or out-of-scope records return `404`. Error example: `{"message":"That UPC is already in use."}`.

Example for `POST /api/items`.

Request: `{"sku":"BEANS","description":"Canned beans","sellingPrice":"2.00","caseSize":12,"itemUpc":"012345678901","caseUpc":"012345678918"}`

Response: `{"id":3,"sku":"BEANS","description":"Canned beans","sellingPrice":"2.00","caseSize":12,"itemUpc":"012345678901","caseUpc":"012345678918","active":true}`

## Screen Requirements

Selection lists support search and status filtering, selecting a row, and opening its detail. Add opens an empty form. Save validates required fields and returns to the list; Cancel returns without saving. Deactivate retains history and checks references. Loading shows "Loading...", empty shows "No records to show.", and failed requests keep entered values with the API message. Actions are enabled only for the roles listed in the API table.

### View: Item Catalog

- Route: `/item-catalog`
- Fields: SKU, description, selling price, case size, item UPC, case UPC, Department, Unit weight kg.
- Actions: Save item, Scan barcode, Deactivate.
- [Screen image](../docs/ui/item-catalog.png) · [Screen flow](../docs/ui/index.html#item-catalog)

### View: Item Catalog Selection

- Route: `/item-catalog-list`
- Fields: Search, Status.
- Actions: Select a row, Open, Add / start.
- [Screen image](../docs/ui/item-catalog-list.png) · [Screen flow](../docs/ui/index.html#item-catalog-list)

## Definition of Done

- [ ] Check the Gherkin acceptance scenarios and the edge case above.
- [ ] Verify access through the UI and direct API requests.
- [ ] Check that the screen fields and API results support SC-001.

## Out of Scope

- Automatic price changes and product imports.
