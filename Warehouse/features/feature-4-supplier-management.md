# Feature: Supplier Management

## Header

**Feature ID:** 4  
**Branch pattern:** feature/4-supplier-management  
**Assignment branch:** design-final  
**Status:** Final design  
**Created:** 2026-10-09  
**Input:** Keep supplier contacts, addresses, account numbers, and ordering information.  
**Depends on:** [Feature 1 - Worker Accounts and Access](feature-1-worker-accounts-and-access.md), [Feature 3 - Item Catalog Management](feature-3-item-catalog-management.md)  
**Sources:** Supplier_Order.docx and Customer_Order.docx: account number, names, addresses; Inventory.xlsx: supplier, ship days, terms, minimumOrderValue order; interview: fax and contact details.  
**Design basis:** Original requirements are retained except for the explicit final rules and linked feedback changes below.

## User Stories

### US-4.1: Maintain supplier contacts
**As an** office clerk  
**I want to** save supplier contact and ordering details  
**So that** I know where to send orders and follow up on missing products

**Priority:** P1  
**Independent test:** Save a supplier with address, fax, ship days, and terms.  
**Acceptance scenarios:** See US-4.1 under Gherkin AC.

### US-4.3: Link products to suppliers
**As an** office clerk  
**I want to** record each supplier's product cost and case size  
**So that** purchasing uses the right source and price

**Priority:** P1  
**Independent test:** Link SKU 240 to Arizona with its case cost and case size.  
**Acceptance scenarios:** See US-4.3 under Gherkin AC.

## Functional Requirements

- **FR-001**: Supplier records MUST have unique account numbers, names, contact details, addresses, and active status.
- **FR-002**: Supplier fax numbers MUST be supported as text and may be left blank.
- **FR-003**: Customer and store records are maintained separately in Feature 20.
- **FR-004**: Suppliers MUST support shipping lead time in days and payment terms.
- **FR-005**: A supplier's minimum-order value MUST include an explicit measurement type; unclear values MUST NOT be treated as currency or cases automatically.
- **FR-006**: Supplier-item links MUST have a case cost and positive case size; a supplier-item pair MUST be unique.
- **FR-007**: Staff MUST be able to search, correct, and deactivate records.
- **FR-008**: Deleting a party referenced by orders MUST be blocked; deactivation MUST preserve those orders.

## Assumptions

- Fax is optional. Staff must confirm the measurement type for each supplier minimum.

## Edge Cases

- A supplier minimumOrderValue has a value without a measurement type. Reject the setting until staff select a type.

## Success Criteria

- **SC-001** · Staff can find and deactivate parties while preserving prior orders and costs.

## Key Entities

- **Supplier**: business supplying stock.
- **SupplierItem**: product purchase terms for a supplier.

## Initial Data Model

### suppliers

| Field | Type | Rules |
|-------|------|-------|
| id | INTEGER PK | Unique supplier ID |
| accountNumber | STRING | Required; unique |
| name, address | STRING | Required |
| contactName, phone, fax | STRING | Optional contacts |
| shipDays | INTEGER | Optional; zero or more |
| paymentTerms | STRING | Optional |
| minimumOrderValue | DECIMAL(12,2) | Optional; nonnegative |
| minimumOrderUnit | ENUM | currency or cases; required when value is set |
| isActive | BOOLEAN | Defaults to true |

### supplierItems

| Field | Type | Rules |
|-------|------|-------|
| id | INTEGER PK | Unique supplier-item link |
| supplierId | INTEGER FK | References suppliers.id |
| itemId | INTEGER FK | References items.id |
| supplierSku | STRING | Optional supplier identifier |
| caseSize | INTEGER | Required; greater than zero |
| caseCost | DECIMAL(12,2) | Required; nonnegative |

## Gherkin AC

### US-4.1 - Maintain supplier contacts

#### Scenario: Maintain supplier contacts
* **Given** a supplier is not listed
* **When** the clerk saves its unique account number, name, address, fax, ship days, and payment terms
* **Then** the supplier appears with those details

### US-4.3 - Link products to suppliers

#### Scenario: Link products to suppliers
* **Given** SKU 240 and supplier Arizona exist
* **When** the clerk saves the supplier's case cost and case size for that item
* **Then** the item appears in Arizona's purchasable product list

### Scenario: Enforce Feature 4 role and record scope
* **Given** each allowed and forbidden role from this feature's API table and two records in different warehouse/customer/assignment scopes
* **When** each role opens the screen, invokes every listed action, and calls every listed API directly
* **Then** permitted in-scope operations follow their success response, forbidden operations return 403, missing sign-in returns 401, and allowed roles requesting another scope receive 404 without a write
* **And** the UI hides forbidden links and disables forbidden actions, and never shows fields outside the permitted response scope

## Data Ownership & Isolation

Supplier maintenance owns suppliers and supplierItems. Feature 20 owns customers and stores. Only office clerks and managers may access supplier costs.

Office staff maintain suppliers, customers and supplier-item links. Ordering reads these records and keeps its own snapshots. Supplier costs are restricted to authorized staff. The API checks scope before returning or changing records.

## API Requirements

All listed roles require an active account. Manager access is across warehouses; all other staff roles are limited to workers.warehouseId. Purchasing clerk and dispatcher use the office clerk role. Customers use only Feature 17 routes. Fields not listed as input are rejected, including identity and role overrides. The server sets actor and timestamps.

Every endpoint below uses the same error shape `{"message":"Human-readable explanation."}`. Invalid input, unknown barcode, insufficient stock, or invalid workflow state returns `400`. Missing/expired sign-in returns `401`. A role forbidden from the operation returns `403` before record lookup. An allowed role requesting a missing or out-of-scope record returns `404`. Concurrent edit/claim or a reused operation reference with a different request returns `409`. An unexpected server failure returns `500` with a general error and rolls back writes. Collections contain only permitted records, even when a caller supplies another warehouse/customer filter. A matching committed operation reference returns its original result, with no repeated writes.

| Method | Endpoint | Allowed roles | Scope | Input or action | Success |
|--------|----------|------|------|-----------------|---------|
| `GET` | `/api/suppliers` | Manager, office clerk | Supplier master and costs | account or name filter | 200 · suppliers |
| `POST` | `/api/suppliers` | Manager, office clerk | Supplier master and costs | accountNumber name contactName phone address fax shipDays paymentTerms minimumOrderValue minimumOrderUnit | 201 · supplier |
| `PATCH` | `/api/suppliers/{id}` | Manager, office clerk | Supplier master and costs | changed supplier fields and active | 200 · supplier |
| `GET` | `/api/suppliers/{id}/items` | Manager, office clerk | Supplier master and costs | list supplier items | 200 · links |
| `PUT` | `/api/suppliers/{id}/items/{itemId}` | Manager, office clerk | Supplier master and costs | caseCost caseSize | 200 · supplier item |

Validation returns `400`. Missing sign-in returns `401` on protected routes. A role without the operation permission receives `403`. Missing or out-of-scope records return `404`. Error example: `{"message":"Choose a measurement type for the supplier minimum."}`.

Example for `PUT /api/suppliers/{id}/items/{itemId}`.

Request: `{"caseCost":"14.40","caseSize":12}`

Response: `{"supplierId":2,"itemId":3,"caseCost":"14.40","caseSize":12}`

## Screen Requirements

Selection lists support search and status filtering, selecting a row, and opening its detail. Add opens an empty form. Save validates required fields and returns to the list; Cancel returns without saving. Deactivate retains history and checks references. Loading shows "Loading...", empty shows "No records to show.", and failed requests keep entered values with the API message. Actions are enabled only for the roles listed in the API table.

### View: Supplier

- Route: `/suppliers`
- Fields: Account number, Name, Address, Contact, Phone, Fax, Ship days, Payment terms, Minimum value, Minimum unit.
- Actions: Save, Deactivate, Cancel.
- [Screen image](../docs/ui/suppliers.png) · [Screen flow](../docs/ui/index.html#suppliers)

### View: Supplier Item

- Route: `/supplier-items`
- Fields: Supplier, Item SKU, Supplier SKU, Case size, Case cost.
- Actions: Save, Cancel.
- [Screen image](../docs/ui/supplier-items.png) · [Screen flow](../docs/ui/index.html#supplier-items)

### View: Supplier Selection

- Route: `/suppliers-list`
- Fields: Search, Status.
- Actions: Select a row, Open, Add / start.
- [Screen image](../docs/ui/suppliers-list.png) · [Screen flow](../docs/ui/index.html#suppliers-list)

### View: Supplier Item Selection

- Route: `/supplier-items-list`
- Fields: Search, Status.
- Actions: Select a row, Open, Add / start.
- [Screen image](../docs/ui/supplier-items-list.png) · [Screen flow](../docs/ui/index.html#supplier-items-list)

## Definition of Done

- [ ] Check the Gherkin acceptance scenarios and the edge case above.
- [ ] Verify access through the UI and direct API requests.
- [ ] Check that the screen fields and API results support SC-001.

## Out of Scope

- Supplier self-service accounts.
