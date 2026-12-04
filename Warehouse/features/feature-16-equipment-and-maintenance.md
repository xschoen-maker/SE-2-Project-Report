# Feature: Equipment and Maintenance

## Header

**Feature ID:** 16  
**Branch pattern:** feature/16-equipment-and-maintenance  
**Assignment branch:** design-final  
**Status:** Final design  
**Created:** 2026-10-09  
**Input:** Record equipment problems, maintenance work, and monthly repair spending.  
**Depends on:** [Feature 1 - Worker Accounts and Access](feature-1-worker-accounts-and-access.md), [Feature 19 - Warehouse Management](feature-19-warehouse-management.md)  
**Sources:** Interview: forklifts, damage, repair costs, maintenance and cleaning crew, and a 5,000-dollar monthly maintenance budget.  
**Design basis:** Original requirements are retained except for the explicit final rules and linked feedback changes below.

## User Stories

### US-16.1: Report an equipment problem
**As a** warehouse worker  
**I want to** report a broken forklift with a description  
**So that** maintenance knows what needs attention

**Priority:** P2  
**Independent test:** Report a problem linked to a recorded forklift.  
**Acceptance scenarios:** See US-16.1 under Gherkin AC.

### US-16.2: Record maintenance work
**As a** maintenance worker  
**I want to** record the work completed and its actual cost  
**So that** the manager can see what was repaired

**Priority:** P2  
**Independent test:** Complete a task and record a 250-dollar repair.  
**Acceptance scenarios:** See US-16.2 under Gherkin AC.

### US-16.3: Compare spending with budget
**As a** manager  
**I want to** see maintenance costs against the month's budget  
**So that** I know how much has been spent

**Priority:** P2  
**Independent test:** Record costs of 5,200 against a monthly budget of 5,000.  
**Acceptance scenarios:** See US-16.3 under Gherkin AC.

## Functional Requirements

- **FR-001**: Equipment records MUST identify the asset, warehouse, active status, and service condition.
- **FR-002**: Maintenance tasks MUST include an asset or warehouse location, problem description, reporter, and report time.
- **FR-003**: Tasks MUST support open, in progress, and completed status and an assigned maintenance worker.
- **FR-004**: Completion MUST include a work note and completion time.
- **FR-005**: Repair costs MUST be recorded as nonnegative exact currency amounts with a cost date and task link.
- **FR-006**: The monthly maintenance budget MUST be configurable; the interview's 5000-dollar value MUST be treated as the initial draft amount, not a permanent hardcoded limit.
- **FR-007**: Monthly spending MUST use dated maintenance costs and MUST exclude supplier inventory purchases.
- **FR-008**: Budget reporting MUST show budget, spending, remaining amount, and overage when spending exceeds budget.
- **FR-009**: This draft MUST NOT block repairs solely because of an overage until the approval policy is confirmed.
- **FR-010**: Equipment and maintenance history MUST remain available after an asset is retired.

- **FR-011:** Only managers assign maintenance workers or modify budgets and equipment master records. An assigned maintenance worker can update status, completion note, and costs on their own task. Staff can report a problem in their warehouse. No customer access is permitted.

## Assumptions

- The initial draft monthly budget is $5,000 and can be changed.

## Edge Cases

- Spending exceeds the monthly budget. Show the overage and keep the task available for repair work.

## Success Criteria

- **SC-001** · Completed tasks have a note and completion time. Monthly spending includes dated maintenance costs.

## Key Entities

- **Equipment**: forklift or other maintained asset.
- **MaintenanceTask**: reported problem or assigned work.
- **MaintenanceCost**: expense linked to a task.
- **MaintenanceBudget**: warehouse budget for a month.

## Initial Data Model

### equipment

| Field | Type | Rules |
|-------|------|-------|
| id | INTEGER PK | Unique equipment ID |
| assetNumber | STRING | Required; unique |
| warehouseId | INTEGER FK | References warehouses.id |
| description | STRING | Required |
| condition | ENUM | in service or out of service |
| isActive | BOOLEAN | Defaults to true |

### maintenanceTasks

| Field | Type | Rules |
|-------|------|-------|
| id | INTEGER PK | Unique task ID |
| equipmentId | INTEGER FK | Optional equipment link |
| locationId | INTEGER FK | Optional location link; at least one target required |
| description | TEXT | Required |
| reportedById, assignedWorkerId | INTEGER FK | Account and worker links |
| status | ENUM | open, in progress, completed |
| reportedAt, completedAt | DATETIME | Report time; completion time when closed |
| workNote | TEXT | Required on completion |

### maintenanceCosts

| Field | Type | Rules |
|-------|------|-------|
| id | INTEGER PK | Unique cost ID |
| taskId | INTEGER FK | References maintenanceTasks.id |
| amount | DECIMAL(12,2) | Nonnegative |
| costDate | DATE | Required |

### maintenanceBudgets

| Field | Type | Rules |
|-------|------|-------|
| id | INTEGER PK | Unique monthly budget |
| warehouseId | INTEGER FK | References warehouses.id |
| month | DATE | First day of month; unique per warehouse |
| amount | DECIMAL(12,2) | Nonnegative; draft initial value 5000 |

## Gherkin AC

### US-16.1 - Report an equipment problem

#### Scenario: Report an equipment problem
* **Given** forklift F1 is in the equipment list
* **When** the worker saves a problem description for F1
* **Then** an open maintenance task is linked to F1

### US-16.2 - Record maintenance work

#### Scenario: Record maintenance work
* **Given** an open maintenance task exists
* **When** the maintenance worker records the repair, completion time, and cost of 250
* **Then** the task is completed and 250 is recorded as maintenance spending

#### Scenario: Reject a negative repair cost
* **Given** a maintenance task exists
* **When** a worker records a cost of minus 25
* **Then** the cost is rejected and spending does not change

### US-16.3 - Compare spending with budget

#### Scenario: Compare spending with budget
* **Given** the monthly budget is 5000 and recorded costs total 5200
* **When** the manager opens the month's spending summary
* **Then** the summary shows spending of 5200 and an overage of 200

### Scenario: Enforce Feature 16 role and record scope
* **Given** each allowed and forbidden role from this feature's API table and two records in different warehouse/customer/assignment scopes
* **When** each role opens the screen, invokes every listed action, and calls every listed API directly
* **Then** permitted in-scope operations follow their success response, forbidden operations return 403, missing sign-in returns 401, and allowed roles requesting another scope receive 404 without a write
* **And** the UI hides forbidden links and disables forbidden actions, and never shows fields outside the permitted response scope

## Data Ownership & Isolation

Maintenance owns equipment, tasks, costs and budgets. Workers report problems, assigned maintenance staff update their tasks, and managers review costs and set budgets. The API checks scope before returning or changing records.

## API Requirements

On POST/PATCH equipment, require manager. On task PATCH, assignedWorkerId is manager-only. Non-manager reporters can submit description and target only.

All listed roles require an active account. Manager access is across warehouses; all other staff roles are limited to workers.warehouseId. Purchasing clerk and dispatcher use the office clerk role. Customers use only Feature 17 routes. Fields not listed as input are rejected, including identity and role overrides. The server sets actor and timestamps.

Every endpoint below uses the same error shape `{"message":"Human-readable explanation."}`. Invalid input, unknown barcode, insufficient stock, or invalid workflow state returns `400`. Missing/expired sign-in returns `401`. A role forbidden from the operation returns `403` before record lookup. An allowed role requesting a missing or out-of-scope record returns `404`. Concurrent edit/claim or a reused operation reference with a different request returns `409`. An unexpected server failure returns `500` with a general error and rolls back writes. Collections contain only permitted records, even when a caller supplies another warehouse/customer filter. A matching committed operation reference returns its original result, with no repeated writes.

| Method | Endpoint | Allowed roles | Scope | Input or action | Success |
|--------|----------|------|------|-----------------|---------|
| `GET` | `/api/equipment` | Manager, maintenance worker, office clerk | Maintenance worker only own assigned tasks; manager assigns, all costs limited to warehouse | warehouseId filter | 200 · assets |
| `POST` | `/api/equipment` | Manager | Maintenance worker only own assigned tasks; manager assigns, all costs limited to warehouse | warehouseId identifier condition | 201 · asset |
| `PATCH` | `/api/equipment/{id}` | Manager | Maintenance worker only own assigned tasks; manager assigns, all costs limited to warehouse | condition active | 200 · asset |
| `GET` | `/api/maintenance-tasks` | Manager, maintenance worker, office clerk | Maintenance worker only own assigned tasks; manager assigns, all costs limited to warehouse | warehouseId status filters | 200 · tasks |
| `POST` | `/api/maintenance-tasks` | Manager, maintenance worker | Maintenance worker only own assigned tasks; manager assigns, all costs limited to warehouse | equipmentId or locationId description | 201 · task |
| `PATCH` | `/api/maintenance-tasks/{id}` | Manager, maintenance worker | Maintenance worker only own assigned tasks; manager assigns, all costs limited to warehouse | assignedWorkerId status workNote | 200 · task |
| `POST` | `/api/maintenance-tasks/{id}/costs` | Manager, maintenance worker | Maintenance worker only own assigned tasks; manager assigns, all costs limited to warehouse | amount costDate | 201 · cost |
| `GET` | `/api/maintenance-budgets` | Manager | Assigned warehouse records only budget and costs | warehouseId month filters | 200 · budget and spending |
| `PUT` | `/api/maintenance-budgets/{warehouseId}/{month}` | Manager | Assigned warehouse records only budget and costs | amount | 200 · budget |

Validation returns `400`. Missing sign-in returns `401` on protected routes. A role without the operation permission receives `403`. Missing or out-of-scope records return `404`.

Example for `POST /api/maintenance-tasks`.

Request: `{"equipmentId":6,"description":"Lift does not start"}`

Response: `{"id":41,"equipmentId":6,"status":"open","description":"Lift does not start"}`

## Screen Requirements

Selection lists support search and status filtering, selecting a row, and opening its detail. Add opens an empty form. Save validates required fields and returns to the list; Cancel returns without saving. Deactivate retains history and checks references. Loading shows "Loading...", empty shows "No records to show.", and failed requests keep entered values with the API message. Actions are enabled only for the roles listed in the API table.

### View: Maintenance

- Route: `/maintenance`
- Fields: Asset or location, problem, assignee, status, completion note, cost, date, monthly budget.
- Actions: Report problem, Update task, Record cost, Save budget.
- [Screen image](../docs/ui/maintenance.png) · [Screen flow](../docs/ui/index.html#maintenance)

### View: Maintenance Selection

- Route: `/maintenance-list`
- Fields: Search, Status.
- Actions: Select a row, Open, Add / start.
- [Screen image](../docs/ui/maintenance-list.png) · [Screen flow](../docs/ui/index.html#maintenance-list)

## Definition of Done

- [ ] Check the Gherkin acceptance scenarios and the edge case above.
- [ ] Verify access through the UI and direct API requests.
- [ ] Check that the screen fields and API results support SC-001.

## Out of Scope

- Repair approval automation and accounting integration.
