# Feature: Worker Accounts and Access

## Header

**Customer master:** [Feature 20](feature-20-customer-management.md).

**Feature ID:** 1  
**Branch pattern:** feature/1-worker-accounts-and-access  
**Assignment branch:** design-final  
**Status:** Final design  
**Created:** 2026-10-09  
**Input:** Identify each worker and limit access to the work they are allowed to do.  
**Sources:** Manager interview: office, receiving, put-away, picking, shipping, drivers, managers, and maintenance workers.  
**Design basis:** Original requirements are retained except for the explicit final rules and linked feedback changes below.

## User Stories

### US-1.1: Create a worker account
**As a** manager  
**I want to** create an account for a worker and assign their role  
**So that** workers use their own accounts

**Priority:** P1  
**Independent test:** Create a receiving worker and check the saved role.  
**Acceptance scenarios:** See US-1.1 under Gherkin AC.

### US-1.2: Sign in and sign out
**As a** warehouse worker  
**I want to** sign in on my phone or an office computer and sign out when finished  
**So that** my work is recorded under my account

**Priority:** P1  
**Independent test:** Sign in, open an allowed page, sign out, and try that page again.  
**Acceptance scenarios:** See US-1.2 under Gherkin AC.

### US-1.3: Restrict access
**As a** manager  
**I want to** give each role only the access it needs  
**So that** customers and unauthorized people cannot change warehouse records

**Priority:** P1  
**Independent test:** Use a customer account to attempt an inventory adjustment.  
**Acceptance scenarios:** See US-1.3 under Gherkin AC.

### US-1.4: Deactivate a worker
**As a** manager  
**I want to** disable an account when someone leaves  
**So that** former workers cannot keep using the system

**Priority:** P1  
**Independent test:** Deactivate a worker and try an existing session.  
**Acceptance scenarios:** See US-1.4 under Gherkin AC.

## Functional Requirements

- **FR-001**: Managers MUST be able to create, edit, and deactivate worker accounts.
- **FR-002**: Each account MUST have a unique username, a name, and at least one assigned role.
- **FR-003**: Passwords MUST be stored as salted hashes and MUST NOT be displayed or stored as plain text.
- **FR-004**: Sign-in MUST require a valid password and an active account; failed attempts MUST return a general sign-in error.
- **FR-005**: Every protected operation MUST check the current account and its permission, including direct requests.
- **FR-006**: Role groups MUST cover manager, office clerk, receiving worker, put-away worker, picker, shipping clerk, driver, maintenance worker, and customer.
- **FR-007**: Customers MUST only see their own orders and the customer-facing catalog; supplier costs and other customers' records MUST remain private.
- **FR-008**: Signing out or deactivating an account MUST invalidate its sessions.
- **FR-009**: Changes to stock and order processing MUST record the worker account and time.
- **FR-010**: Assigned warehouse tasks MUST be usable on a phone, and managers MUST be able to view task assignments and progress.

- **FR-011:** Worker records MUST include warehouseId (warehouses.id) and defaultMenu (office, floor, or driver). Managers assign roles. Purchasing clerk and dispatcher are office-clerk duties. Sessions expire after 30 minutes of inactivity. Customer approval is maintained by Feature 20 and checked on every shop request.

- **FR-012:** Manager-created customer accounts MUST have customerId and no workerId. Staff accounts MUST have workerId and no customerId. At least one active manager MUST remain.

- **FR-013:** A worker role grants only its listed operations. Office clerk does not grant receiving, picking, put-away, shipping, or driver operations. Driver does not grant office, warehouse-floor, or customer-shop operations. Warehouse roles do not grant office or customer-shop operations. Only an active approved customer account accesses the shop, including when a manager is signed in as staff.
- **FR-014:** The UI MUST hide forbidden navigation, disable forbidden actions on permitted read-only screens, and deny forbidden direct URLs before displaying protected fields. API authorization MUST independently enforce the same permission matrix. Signing out MUST clear the current screen and prevent Back or reload from restoring protected content without authentication. The prototype role selector exists only to demonstrate separate sample accounts; production roles MUST come from the authenticated server session.

## Assumptions

- Managers assign worker roles. Tasks and their progress come from the features that create them.

## Edge Cases

- Disabled account or an invalid password. Reject sign-in with a general error. Deactivating a worker invalidates their sessions.

## Success Criteria

- **SC-001** · An active worker can sign in and see their assigned tasks. A deactivated worker cannot open a protected view.

## Key Entities

- **Worker**: employee identity and name; linked to an account.
- **UserAccount**: sign-in credentials and active status; may belong to a worker or a customer.
- **Role and Permission**: allowed tasks assigned through roles.
- **Session**: current sign-in for an account.

## Initial Data Model

### workers

| Field | Type | Rules |
|-------|------|-------|
| id | INTEGER PK | Unique worker ID |
| name | STRING | Required |
| warehouseId | INTEGER FK | Required for warehouse staff, references warehouses.id |
| defaultMenu | ENUM | office, floor, driver |
| isActive | BOOLEAN | Defaults to true |

### userAccounts

| Field | Type | Rules |
|-------|------|-------|
| id | INTEGER PK | Unique account ID |
| username | STRING | Required; unique |
| passwordHash | STRING | Required; salted hash only |
| workerId | INTEGER FK | Optional; references workers.id |
| customerId | INTEGER FK | Optional; references customers.id from Feature 20 |
| isActive | BOOLEAN | Defaults to true |

### roles

| Field | Type | Rules |
|-------|------|-------|
| id | INTEGER PK | Unique role ID |
| name | STRING | Required; unique |

### permissions

| Field | Type | Rules |
|-------|------|-------|
| id | INTEGER PK | Unique permission ID |
| operation | STRING | Required; unique task name |

### userRoles

| Field | Type | Rules |
|-------|------|-------|
| userId | INTEGER FK | References userAccounts.id |
| roleId | INTEGER FK | References roles.id |

### rolePermissions

| Field | Type | Rules |
|-------|------|-------|
| roleId | INTEGER FK | References roles.id |
| permissionId | INTEGER FK | References permissions.id |

### sessions

| Field | Type | Rules |
|-------|------|-------|
| id | INTEGER PK | Unique session ID |
| userId | INTEGER FK | References userAccounts.id |
| tokenHash | STRING | Required; unique |
| expiresAt | DATETIME | Required expiration |
| revokedAt | DATETIME | Optional; set on sign-out or deactivation |

## Gherkin AC

### US-1.1 - Create a worker account

#### Scenario: Create a worker account
* **Given** a new receiving worker needs access
* **When** the manager saves the worker's name, unique username, initial password, and receiving role
* **Then** the account is created with receiving access

#### Scenario: Reject a duplicate username
* **Given** a worker account named receiver1 exists
* **When** the manager creates another account named receiver1
* **Then** the duplicate is rejected and the original account remains

### US-1.2 - Sign in and sign out

#### Scenario: Sign in and sign out
* **Given** an active worker account exists
* **When** the worker signs in with valid credentials
* **Then** the worker can open the pages allowed by their role

#### Scenario: Sign out
* **Given** a worker is signed in
* **When** the worker signs out
* **Then** protected warehouse pages cannot be opened using that session

#### Scenario: Reject an invalid password
* **Given** an active account exists
* **When** someone signs in with an incorrect password
* **Then** no session is created

### US-1.3 - Restrict access

#### Scenario: Restrict access
* **Given** a customer is signed in
* **When** the customer attempts to adjust warehouse stock
* **Then** access is denied and no stock record changes

### US-1.4 - Deactivate a worker

#### Scenario: Deactivate a worker
* **Given** a worker has an active session
* **When** the manager deactivates the account
* **Then** the existing session stops working and new sign-in attempts are denied

### Scenario Outline: Reject cross-role workflows
* **Given** an active account with only the role below
* **When** it opens the forbidden UI route or calls the corresponding API directly
* **Then** the menu link is absent, the direct UI route displays Access denied without protected fields, the API returns 403, and no record changes

| Role | Forbidden screen | Forbidden API |
|---|---|---|
| office clerk | receiving-scan | POST /api/receipts |
| office clerk | put-away-scan | POST /api/put-away-tasks/1/transfers |
| office clerk | picking-scan | POST /api/pick-tasks/1/picks |
| office clerk | shipping-scan | POST /api/shipments/1/verify |
| office clerk | driver-menu | POST /api/delivery-confirmations |
| driver | office-menu | POST /api/customers |
| driver | receiving-scan | POST /api/receipts |
| driver | shop | GET /api/shop/items |
| picker | office-menu | POST /api/purchase-orders |
| picker | driver-menu | POST /api/delivery-confirmations |
| picker | shop | GET /api/shop/items |
| customer | office-menu | GET /api/workers |
| customer | floor-menu | POST /api/receipts |
| customer | driver-menu | GET /api/delivery-runs |
| manager | shop | GET /api/shop/items |

### Scenario: An allowed screen still restricts actions
* **Given** an office clerk can view automatic-order results and store information
* **When** the clerk tries to enable automatic ordering or approve a store online
* **Then** those buttons are disabled and the corresponding direct API writes return 403

### Scenario: Signed out navigation does not reveal protected work
* **Given** a driver viewed an assigned manifest
* **When** the driver signs out and opens the manifest by Back, direct URL, or reload
* **Then** sign-in is displayed without the manifest and direct API access returns 401

### Scenario: Assigned floor roles remain distinct
* **Given** a picker account without receiving, put-away or shipping permission
* **When** the picker opens a receiving, put-away or shipping screen
* **Then** the screen is denied even though the picker can open the warehouse-floor menu

## Data Ownership & Isolation

Managers manage accounts and roles. Each signed-in user can read their own session. Accounts own sessions and permission assignments. Other features read account IDs for history. The API checks scope before returning or changing records.

## API Requirements

All listed roles require an active account. Manager access is across warehouses; all other staff roles are limited to workers.warehouseId. Purchasing clerk and dispatcher use the office clerk role. Customers use only Feature 17 routes. Fields not listed as input are rejected, including identity and role overrides. The server sets actor and timestamps.

Every endpoint below uses the same error shape `{"message":"Human-readable explanation."}`. Invalid input, unknown barcode, insufficient stock, or invalid workflow state returns `400`. Missing/expired sign-in returns `401`. A role forbidden from the operation returns `403` before record lookup. An allowed role requesting a missing or out-of-scope record returns `404`. Concurrent edit/claim or a reused operation reference with a different request returns `409`. An unexpected server failure returns `500` with a general error and rolls back writes. Collections contain only permitted records, even when a caller supplies another warehouse/customer filter. A matching committed operation reference returns its original result, with no repeated writes.

| Method | Endpoint | Allowed roles | Scope | Input or action | Success |
|--------|----------|------|------|-----------------|---------|
| `POST` | `/api/sessions` | Public sign-in | Credentials only; response excludes hashes | username password | 201 · token |
| `GET` | `/api/sessions/current` | Any signed-in role | Own account/session only | current session | 200 · account and roles |
| `DELETE` | `/api/sessions/current` | Any signed-in role | Own account/session only | sign out | 204, no body |
| `GET` | `/api/workers` | Manager | Worker accounts; no password/hash in output | list workers and task progress | 200 · workers |
| `POST` | `/api/workers` | Manager | Worker accounts; no password/hash in output | name username password roles | 201 · worker |
| `PATCH` | `/api/workers/{id}` | Manager | Worker accounts; no password/hash in output | name roles active | 200 · worker |

Validation returns `400`. Invalid credentials return `401` with "Sign-in failed." Account responses exclude passwords and password hashes. Missing sign-in returns `401` on protected routes. A role without the operation permission receives `403`. Missing or out-of-scope records return `404`. Error example: `{"message":"Sign-in failed."}`.

Example for `POST /api/sessions`.

Request: `{"username":"picker1","password":"example-password"}`

Response: `{"token":"example-session-token"}`

## Screen Requirements

Selection lists support search and status filtering, selecting a row, and opening its detail. Add opens an empty form. Save validates required fields and returns to the list; Cancel returns without saving. Deactivate retains history and checks references. Loading shows "Loading...", empty shows "No records to show.", and failed requests keep entered values with the API message. Actions are enabled only for the roles listed in the API table.

### View: Sign In

- Route: `/sign-in`
- Fields: Username, password.
- Actions: Sign in.
- [Screen image](../docs/ui/sign-in.png) · [Screen flow](../docs/ui/index.html#sign-in)

### View: Worker Accounts

- Route: `/worker-accounts`
- Fields: Name, username, roles, active status, Warehouse, Default menu.
- Actions: Save account, Deactivate.
- [Screen image](../docs/ui/worker-accounts.png) · [Screen flow](../docs/ui/index.html#worker-accounts)

### View: Worker Accounts Selection

- Route: `/worker-accounts-list`
- Fields: Search, Status.
- Actions: Select a row, Open, Add / start.
- [Screen image](../docs/ui/worker-accounts-list.png) · [Screen flow](../docs/ui/index.html#worker-accounts-list)

### View: Office

- Route: `/office-menu`
- Fields: Read-only results shown in the image.
- Actions: Select a row, Open, Add / start.
- [Screen image](../docs/ui/office-menu.png) · [Screen flow](../docs/ui/index.html#office-menu)

### View: Warehouse Floor

- Route: `/floor-menu`
- Fields: Read-only results shown in the image.
- Actions: Select a row, Open, Add / start.
- [Screen image](../docs/ui/floor-menu.png) · [Screen flow](../docs/ui/index.html#floor-menu)

### View: Driver

- Route: `/driver-menu`
- Fields: Read-only results shown in the image.
- Actions: Select a row, Open, Add / start.
- [Screen image](../docs/ui/driver-menu.png) · [Screen flow](../docs/ui/index.html#driver-menu)

### View: Access denied

- Route: `/access-denied`
- Show "Your account role cannot open this screen" and a return link to its allowed menu.
- No forbidden form, customer, order, or warehouse fields are rendered in the visible view.
- [Screen image](../docs/ui/access-denied.png) · [Screen flow](../docs/ui/index.html#access-denied)

Sign In adds a labeled Demo account role selector to simulate office clerk, each warehouse-floor role, driver, maintenance worker, customer, and manager. Signed-in views display that role and Sign out. Office, floor, driver and customer navigation is filtered by the same route matrix used for direct-link checks.

## Definition of Done

- [ ] Check the Gherkin acceptance scenarios and the edge case above.
- [ ] Verify access through the UI and direct API requests.
- [ ] Check that the screen fields and API results support SC-001.

## Out of Scope

- External identity providers.
