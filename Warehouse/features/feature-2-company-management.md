# Feature: Company Management

## Header

**Feature ID:** 2  
**Assignment branch:** design-final  
**Status:** Final design  
**Updated:** 2026-12-04  
**Sources:** Warehouse Features and Stories, Warehouse UI Slides, and Professor North's PR #3 review.  
**Depends on:** [Accounts](feature-1-worker-accounts-and-access.md), [Inventory](feature-5-inventory-control.md).

## User Stories

### US-2.1: Company Management
**As an** office clerk **I want to** maintain the company address **so that** order documents show the correct sender.

**Priority:** P1  
**Independent test:** Correct sender address.

## Functional Requirements

- **FR-001:** Company MUST have a nonblank name and address.
- **FR-002:** Managers and office clerks MUST read and update company name, address, phone, and fax.
- **FR-003:** A company referenced by warehouses or orders MUST NOT be deleted.
- **FR-004:** Updates MUST affect new document snapshots only. Warehouse and location maintenance belongs to Feature 19.

## Assumptions

One company is initially configured.

## Edge Cases

Reject blank name. 400 is returned without changing the company

## Success Criteria

- **SC-001:** All acceptance scenarios below pass, including denied access and rejected changes.

## Key Entities

- **companies** owns the records described below.

## Initial Data Model

### companies

| Field | Type | Rules |
|---|---|---|
| id | INTEGER PK | Unique |
| name, address | STRING | Required |
| phone, fax | STRING | Optional |
| isActive | BOOLEAN | Defaults true |

## Gherkin AC

### Scenario: Correct sender address
* **Given** a company and old shipment exist
* **When** the clerk updates the address
* **Then** new forms use the correction and the old shipment retains its snapshot

### Scenario: Reject blank name
* **Given** a company exists
* **When** the clerk saves an empty name
* **Then** 400 is returned without changing the company

### Scenario: Enforce Feature 2 role and record scope
* **Given** each allowed and forbidden role from this feature's API table and two records in different warehouse/customer/assignment scopes
* **When** each role opens the screen, invokes every listed action, and calls every listed API directly
* **Then** permitted in-scope operations follow their success response, forbidden operations return 403, missing sign-in returns 401, and allowed roles requesting another scope receive 404 without a write
* **And** the UI hides forbidden links and disables forbidden actions, and never shows fields outside the permitted response scope

## Data Ownership & Isolation

Owns company master data. Only managers and office clerks maintain it. Shipping reads sender details through its own authorized document API.

## API Requirements

All listed roles require an active account. Manager access is across warehouses; all other staff roles are limited to workers.warehouseId. Purchasing clerk and dispatcher use the office clerk role. Customers use only Feature 17 routes. Fields not listed as input are rejected, including identity and role overrides. The server sets actor and timestamps.

Every endpoint below uses the same error shape `{"message":"Human-readable explanation."}`. Invalid input, unknown barcode, insufficient stock, or invalid workflow state returns `400`. Missing/expired sign-in returns `401`. A role forbidden from the operation returns `403` before record lookup. An allowed role requesting a missing or out-of-scope record returns `404`. Concurrent edit/claim or a reused operation reference with a different request returns `409`. An unexpected server failure returns `500` with a general error and rolls back writes. Collections contain only permitted records, even when a caller supplies another warehouse/customer filter. A matching committed operation reference returns its original result, with no repeated writes.

| Method | Endpoint | Allowed roles | Scope | Input or action | Success |
|---|---|---|---|---|---|
| GET | `/api/companies` | Manager, office clerk | Company master | company selection | 200 companies |
| POST | `/api/companies` | Manager, office clerk | Company master | name address phone fax | 201 company |
| PATCH | `/api/companies/{id}` | Manager, office clerk | Company master | changed company fields | 200 company |

## Screen Requirements

Selection lists support search and status filtering, selecting a row, and opening its detail. Add opens an empty form. Save validates required fields and returns to the list; Cancel returns without saving. Deactivate retains history and checks references. Loading shows "Loading...", empty shows "No records to show.", and failed requests keep entered values with the API message. Actions are enabled only for the roles listed in the API table.

### View: Company

- Route: `/company`
- Fields: Name, Address, Phone, Fax.
- Actions: Save, Cancel.
- [Screen image](../docs/ui/company.png) · [Screen flow](../docs/ui/index.html#company)

### View: Company Selection

- Route: `/company-list`
- Fields: Search, Status.
- Actions: Select a row, Open, Add / start.
- [Screen image](../docs/ui/company-list.png) · [Screen flow](../docs/ui/index.html#company-list)

## Definition of Done

- [ ] Pass all Gherkin scenarios through UI and direct API requests.
- [ ] Check role and record scope on every route.
- [ ] Verify saved values and all screen images match this specification.

## Out of Scope

Warehouse location maintenance, which is Feature 19.
