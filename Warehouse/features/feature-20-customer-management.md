# Feature: Customer and Store Management

## Header

**Feature ID:** 20  
**Assignment branch:** design-final  
**Status:** Final design  
**Updated:** 2026-12-04  
**Sources:** Warehouse Features and Stories, Warehouse UI Slides, and Professor North's PR #3 review.  
**Depends on:** [Accounts](feature-1-worker-accounts-and-access.md), [Inventory](feature-5-inventory-control.md).

## User Stories

### US-20.1: Customer and Store Management
**As an** office clerk **I want to** maintain customer stores **so that** orders use the correct address, discount, and approval.

**Priority:** P1  
**Independent test:** Save store.

## Functional Requirements

- **FR-001:** Customers MUST have a unique customerNumber, name, businessAddress, shippingAddress, and active status.
- **FR-002:** Contact name, phone, and fax MUST be text and may be blank.
- **FR-003:** discountPercent MUST be between 0 and 100 inclusive and default to zero. New orders MUST snapshot the discount.
- **FR-004:** Managers MUST approve online access and create a linked customer account using Feature 1. Clerks MUST NOT grant roles or online approval.
- **FR-005:** Managers and office clerks MUST search, add, correct, and deactivate stores. Existing orders MUST retain address and price snapshots.
- **FR-006:** Customers MUST NOT enumerate or edit customer records. They read only their own profile through the customer shop endpoint.

## Assumptions

A customer store is the delivery recipient. Discount applies to unit selling price and is rounded to cents before line multiplication.

## Edge Cases

Deny another customer profile. staff routes return 403 and an out-of-scope customer shop record returns 404

## Success Criteria

- **SC-001:** All acceptance scenarios below pass, including denied access and rejected changes.

## Key Entities

- **customers** owns the records described below.

## Initial Data Model

### customers

| Field | Type | Rules |
|---|---|---|
| id | INTEGER PK | Unique |
| customerNumber | STRING | Required, unique |
| name, businessAddress, shippingAddress | STRING | Required |
| contactName, phone, fax | STRING | Optional |
| discountPercent | DECIMAL(5,2) | 0 through 100, default 0 |
| onlineApproved | BOOLEAN | Default false, manager only |
| isActive | BOOLEAN | Default true |

## Gherkin AC

### Scenario: Save store
* **Given** customer number S10 is unused
* **When** the clerk saves a store with discount 10
* **Then** the store is saved with onlineApproved false

### Scenario: Deny another customer profile
* **Given** customer A is signed in
* **When** A requests staff customer routes or customer B profile
* **Then** staff routes return 403 and an out-of-scope customer shop record returns 404

### Scenario: Enforce Feature 20 role and record scope
* **Given** each allowed and forbidden role from this feature's API table and two records in different warehouse/customer/assignment scopes
* **When** each role opens the screen, invokes every listed action, and calls every listed API directly
* **Then** permitted in-scope operations follow their success response, forbidden operations return 403, missing sign-in returns 401, and allowed roles requesting another scope receive 404 without a write
* **And** the UI hides forbidden links and disables forbidden actions, and never shows fields outside the permitted response scope

## Data Ownership & Isolation

Owns customer master records. Feature 1 owns credentials. Staff orders use Feature 10. Online ordering uses Feature 17. Returned staff contacts are limited to authorized office clerks and managers.

## API Requirements

All listed roles require an active account. Manager access is across warehouses; all other staff roles are limited to workers.warehouseId. Purchasing clerk and dispatcher use the office clerk role. Customers use only Feature 17 routes. Fields not listed as input are rejected, including identity and role overrides. The server sets actor and timestamps.

Every endpoint below uses the same error shape `{"message":"Human-readable explanation."}`. Invalid input, unknown barcode, insufficient stock, or invalid workflow state returns `400`. Missing/expired sign-in returns `401`. A role forbidden from the operation returns `403` before record lookup. An allowed role requesting a missing or out-of-scope record returns `404`. Concurrent edit/claim or a reused operation reference with a different request returns `409`. An unexpected server failure returns `500` with a general error and rolls back writes. Collections contain only permitted records, even when a caller supplies another warehouse/customer filter. A matching committed operation reference returns its original result, with no repeated writes.

| Method | Endpoint | Allowed roles | Scope | Input or action | Success |
|---|---|---|---|---|---|
| GET | `/api/customers` | Manager, office clerk | Customer contact/discount master | customerNumber name filters | 200 stores |
| POST | `/api/customers` | Manager, office clerk | Customer contact/discount master | customerNumber name businessAddress shippingAddress discountPercent | 201 store |
| PATCH | `/api/customers/{id}` | Manager, office clerk | Customer contact/discount master | changed contact address discount fields, isActive | 200 store |
| POST | `/api/customers/{id}/online-approval` | Manager | Customer contact/discount master | approved boolean | 200 store |

## Screen Requirements

Selection lists support search and status filtering, selecting a row, and opening its detail. Add opens an empty form. Save validates required fields and returns to the list; Cancel returns without saving. Deactivate retains history and checks references. Loading shows "Loading...", empty shows "No records to show.", and failed requests keep entered values with the API message. Actions are enabled only for the roles listed in the API table.

### View: Customer Store

- Route: `/customers`
- Fields: Customer number, Name, Business address, Shipping address, Phone, Fax, Discount percent, Online approval (manager only).
- Actions: Save, Deactivate, Approve online access, Cancel.
- [Screen image](../docs/ui/customers.png) · [Screen flow](../docs/ui/index.html#customers)

### View: Customer Store Selection

- Route: `/customers-list`
- Fields: Search, Status.
- Actions: Select a row, Open, Add / start.
- [Screen image](../docs/ui/customers-list.png) · [Screen flow](../docs/ui/index.html#customers-list)

## Definition of Done

- [ ] Pass all Gherkin scenarios through UI and direct API requests.
- [ ] Check role and record scope on every route.
- [ ] Verify saved values and all screen images match this specification.

## Out of Scope

Customer self-registration and supplier account management.
