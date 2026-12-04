# Feature: Warehouse Management

## Header

**Feature ID:** 19  
**Assignment branch:** design-final  
**Status:** Final design  
**Updated:** 2026-12-04  
**Sources:** Warehouse Features and Stories, Warehouse UI Slides, and Professor North's PR #3 review.  
**Depends on:** [Accounts](feature-1-worker-accounts-and-access.md), [Inventory](feature-5-inventory-control.md).

## User Stories

### US-19.1: Warehouse Management
**As a** manager **I want to** maintain warehouse sites, doors, bins, and slots **so that** workers can find stock and follow task directions.

**Priority:** P1  
**Independent test:** Save a location.

## Functional Requirements

- **FR-001:** Warehouses MUST have a company, name, address, and active status.
- **FR-002:** Locations MUST have a warehouse, unique code within that warehouse, type, bin, slot, and nonnegative walkSequence. Types are receiving, storage, packing, shipping, and damaged.
- **FR-003:** Workers MUST search active locations by code and find items or empty storage locations within their assigned warehouse.
- **FR-004:** A referenced warehouse or location MUST be deactivated rather than deleted. Stock or open tasks MUST block deactivation.
- **FR-005:** Office clerks and managers MUST maintain warehouses and locations. Other workers MUST have read access only in their assigned warehouse.

## Assumptions

Walking positions are entered by staff. Storage availability is a worker-confirmed choice because shelf dimensions are not supplied.

## Edge Cases

Keep occupied location active. 400 is returned and the location remains active

## Success Criteria

- **SC-001:** All acceptance scenarios below pass, including denied access and rejected changes.

## Key Entities

- **warehouses** owns the records described below.
- **locations** owns the records described below.

## Initial Data Model

### warehouses

| Field | Type | Rules |
|---|---|---|
| id | INTEGER PK | Unique |
| companyId | INTEGER FK | companies.id from Feature 2 |
| name, address | STRING | Required |
| isActive | BOOLEAN | Defaults true |

### locations

| Field | Type | Rules |
|---|---|---|
| id | INTEGER PK | Unique |
| warehouseId | INTEGER FK | warehouses.id |
| code | STRING | Unique within warehouse |
| bin, slot | STRING | Location labels |
| type | ENUM | receiving, storage, packing, shipping, damaged |
| walkSequence | INTEGER | Nonnegative walking order, ties use code |
| isActive | BOOLEAN | Defaults true |

## Gherkin AC

### Scenario: Save a location
* **Given** warehouse 1 exists
* **When** the clerk adds A-02 at walking position 2
* **Then** the location appears in warehouse 1 only

### Scenario: Keep occupied location active
* **Given** A-02 holds 24 units
* **When** the clerk deactivates A-02
* **Then** 400 is returned and the location remains active

### Scenario: Enforce Feature 19 role and record scope
* **Given** each allowed and forbidden role from this feature's API table and two records in different warehouse/customer/assignment scopes
* **When** each role opens the screen, invokes every listed action, and calls every listed API directly
* **Then** permitted in-scope operations follow their success response, forbidden operations return 403, missing sign-in returns 401, and allowed roles requesting another scope receive 404 without a write
* **And** the UI hides forbidden links and disables forbidden actions, and never shows fields outside the permitted response scope

## Data Ownership & Isolation

Owns warehouses and locations. Feature 2 owns companies. Staff access is limited by workers.warehouseId, except managers who may select a warehouse. Customers have no access.

## API Requirements

All listed roles require an active account. Manager access is across warehouses; all other staff roles are limited to workers.warehouseId. Purchasing clerk and dispatcher use the office clerk role. Customers use only Feature 17 routes. Fields not listed as input are rejected, including identity and role overrides. The server sets actor and timestamps.

Every endpoint below uses the same error shape `{"message":"Human-readable explanation."}`. Invalid input, unknown barcode, insufficient stock, or invalid workflow state returns `400`. Missing/expired sign-in returns `401`. A role forbidden from the operation returns `403` before record lookup. An allowed role requesting a missing or out-of-scope record returns `404`. Concurrent edit/claim or a reused operation reference with a different request returns `409`. An unexpected server failure returns `500` with a general error and rolls back writes. Collections contain only permitted records, even when a caller supplies another warehouse/customer filter. A matching committed operation reference returns its original result, with no repeated writes.

| Method | Endpoint | Allowed roles | Scope | Input or action | Success |
|---|---|---|---|---|---|
| GET | `/api/warehouses` | Manager, receiving worker, put-away worker, picker, shipping clerk, office clerk, maintenance worker, driver | Assigned warehouse records only locations; customer addresses excluded | companyId filter | 200 warehouses |
| POST | `/api/warehouses` | Manager, office clerk | Assigned warehouse records only locations; customer addresses excluded | companyId name address | 201 warehouse |
| PATCH | `/api/warehouses/{id}` | Manager, office clerk | Assigned warehouse records only locations; customer addresses excluded | name address isActive | 200 warehouse |
| GET | `/api/warehouses/{id}/locations` | Manager, receiving worker, put-away worker, picker, shipping clerk, office clerk, maintenance worker, driver | Assigned warehouse records only locations; customer addresses excluded | code itemId empty filters | 200 locations |
| POST | `/api/warehouses/{id}/locations` | Manager, office clerk | Assigned warehouse records only locations; customer addresses excluded | code type bin slot walkSequence | 201 location |
| PATCH | `/api/locations/{id}` | Manager, office clerk | Assigned warehouse records only locations; customer addresses excluded | changed location fields | 200 location |

## Screen Requirements

Selection lists support search and status filtering, selecting a row, and opening its detail. Add opens an empty form. Save validates required fields and returns to the list; Cancel returns without saving. Deactivate retains history and checks references. Loading shows "Loading...", empty shows "No records to show.", and failed requests keep entered values with the API message. Actions are enabled only for the roles listed in the API table.

### View: Warehouse

- Route: `/warehouses`
- Fields: Company, Name, Address, Active.
- Actions: Save, Deactivate, Cancel.
- [Screen image](../docs/ui/warehouses.png) · [Screen flow](../docs/ui/index.html#warehouses)

### View: Location

- Route: `/locations`
- Fields: Warehouse, Code, Type, Bin, Slot, Walking sequence, Active.
- Actions: Save, Deactivate, Cancel.
- [Screen image](../docs/ui/locations.png) · [Screen flow](../docs/ui/index.html#locations)

### View: Warehouse Selection

- Route: `/warehouses-list`
- Fields: Search, Status.
- Actions: Select a row, Open, Add / start.
- [Screen image](../docs/ui/warehouses-list.png) · [Screen flow](../docs/ui/index.html#warehouses-list)

### View: Location Selection

- Route: `/locations-list`
- Fields: Search, Status.
- Actions: Select a row, Open, Add / start.
- [Screen image](../docs/ui/locations-list.png) · [Screen flow](../docs/ui/index.html#locations-list)

## Definition of Done

- [ ] Pass all Gherkin scenarios through UI and direct API requests.
- [ ] Check role and record scope on every route.
- [ ] Verify saved values and all screen images match this specification.

## Out of Scope

Automatic space or shortest-path optimization.
