# Feature: Route and Dispatch Planning

## Header

**Customer master:** [Feature 20](feature-20-customer-management.md).

**Feature ID:** 13  
**Branch pattern:** feature/13-route-and-dispatch-planning  
**Assignment branch:** design-final  
**Status:** Final design  
**Created:** 2026-10-09  
**Input:** Organize daily delivery runs, trucks, drivers, store stops, and shipment manifests.  
**Depends on:** [Feature 1 - Worker Accounts and Access](feature-1-worker-accounts-and-access.md), [Feature 4 - Supplier Management](feature-4-supplier-management.md)  
**Sources:** Presentation slide 4: Routes; interview: about 40 stores per day, 10 trucks, 5-8 routes, and routes that differ by day.  
**Design basis:** Original requirements are retained except for the explicit final rules and linked feedback changes below.

## User Stories

### US-13.1: Plan a day's route
**As a** dispatcher  
**I want to** create ordered store stops for a delivery date  
**So that** drivers know which stores to visit

**Priority:** P1  
**Independent test:** Create a run for two stores and check their stop order.  
**Acceptance scenarios:** See US-13.1 under Gherkin AC.

### US-13.2: Assign truck and driver
**As a** dispatcher  
**I want to** assign an available truck and driver  
**So that** each run has someone and a vehicle to carry the goods

**Priority:** P1  
**Independent test:** Assign a driver and truck to a dated run.  
**Acceptance scenarios:** See US-13.2 under Gherkin AC.

### US-13.3: Build a manifest
**As a** shipping clerk  
**I want to** assign shipments to the right store stop and view the load  
**So that** the driver takes the right goods on the right route

**Priority:** P1  
**Independent test:** Assign two store shipments and view the manifest.  
**Acceptance scenarios:** See US-13.3 under Gherkin AC.

## Functional Requirements

- **FR-001**: Delivery runs MUST have a unique reference, date, ordered stops, and status.
- **FR-002**: Each stop MUST reference an active customer and snapshot its delivery address.
- **FR-003**: Stops MUST have a positive sequence unique within a run.
- **FR-004**: Runs MUST use active worker driver records and active trucks.
- **FR-005**: A driver or truck MUST NOT be assigned to overlapping runs; start and end times MUST support that check.
- **FR-006**: Shipments MUST be assigned to the stop for their actual customer and MUST NOT appear on two runs.
- **FR-007**: The manifest MUST list driver, truck, date, store stops, shipment references, and loaded item quantities.
- **FR-008**: Changing a driver or truck before departure MUST preserve the run's stop and shipment links.
- **FR-009**: The numbers in the interview MUST be treated as current operating volumes, not hardcoded limits.
- **FR-010**: Stop order MUST be entered manually. Truck load MUST be checked against entered maxLoadKg using shipment unit quantities and item unitWeightKg. Unknown weight or capacity MUST block marking loaded.

- **FR-011:** The reserved truck/driver interval MUST run from loadingStartsAt through expected return endsAt, including loading, travel, and stop service. Intervals overlap when A.start < B.end and B.start < A.end. Equality at a boundary is allowed. Planned, loaded and departed runs block assignments; completed and cancelled runs release them. A late departed run MUST keep its resources blocked until actual completion.

- **FR-012:** Stop arrival and departure times MUST lie within the run interval and follow sequence without overlap. Dispatch MUST enter timing; the system MUST NOT infer travel times. Driver or truck changes, loads and stop edits MUST revalidate timing and capacity atomically.

- **FR-013:** A run MUST transition planned -> loaded -> departed -> completed. Cancel is allowed only before departure. Mark loaded requires scanning each shipment or tub against the manifest and an assigned active shipping door. Driver sees only their assigned run and next stop. Completed/departed plans MUST NOT be edited.

- **FR-014:** Loading a manifest is a shared shipping-clerk/assigned-driver operation. A driver sees only their own truck load screen and manifest; this does not grant the general warehouse-floor menu, receiving, put-away, picking, or office dispatch editing. Office clerks schedule runs and read manifests but cannot load trucks or record deliveries.

## Assumptions

- Dispatch enters stop order manually. Start and end times are available for overlap checks.

## Edge Cases

- A truck or driver already has an overlapping run. Reject the assignment and identify the conflict.

## Success Criteria

- **SC-001** · A run manifest shows ordered stops and shipment quantities, with each shipment assigned once.

## Key Entities

- **Truck**: vehicle available for delivery work.
- **DeliveryRun**: one day's planned trip.
- **DeliveryStop**: ordered customer visit.
- **RunShipment**: assignment of a shipment to a run stop.

## Initial Data Model

### trucks

| Field | Type | Rules |
|-------|------|-------|
| id | INTEGER PK | Unique truck ID |
| vehicleNumber | STRING | Required; unique |
| maxLoadKg | DECIMAL(10,3) | Required positive load limit |
| isActive | BOOLEAN | Defaults to true |

### deliveryRuns

| Field | Type | Rules |
|-------|------|-------|
| id | INTEGER PK | Unique run ID |
| reference | STRING | Required; unique |
| deliveryDate | DATE | Required |
| loadingStartsAt, startsAt, endsAt | DATETIME | Loading start <= travel start < expected return |
| shippingDoorId | INTEGER FK | Active shipping location in run warehouse |
| completedAt | DATETIME | Actual return, set on completion |
| driverId | INTEGER FK | References workers.id |
| truckId | INTEGER FK | References trucks.id |
| status | ENUM | planned, loaded, departed, completed, cancelled |

### deliveryStops

| Field | Type | Rules |
|-------|------|-------|
| id | INTEGER PK | Unique stop ID |
| runId | INTEGER FK | References deliveryRuns.id |
| customerId | INTEGER FK | References customers.id |
| sequence | INTEGER | Positive; unique within run |
| arrivalAt, departureAt | DATETIME | Ordered stop times within run interval |
| deliveryAddress | STRING | Required snapshot |

### runShipments

| Field | Type | Rules |
|-------|------|-------|
| id | INTEGER PK | Unique assignment ID |
| stopId | INTEGER FK | References deliveryStops.id |
| shipmentId | INTEGER FK | References shipments.id; unique |

deliveryRuns also has `warehouseId INTEGER FK` to warehouses.id. All stop shipments and the shipping door must belong to that warehouse.

## Gherkin AC

### US-13.1 - Plan a day's route

#### Scenario: Plan a day's route
* **Given** two active customer stores exist
* **When** the dispatcher saves a dated route with those stores in order
* **Then** the route shows the date, stop sequence, and store addresses

### US-13.2 - Assign truck and driver

#### Scenario: Assign truck and driver
* **Given** an active driver and truck are available
* **When** the dispatcher assigns them to a run
* **Then** the run shows the driver and truck

#### Scenario: Prevent overlapping truck assignments
* **Given** truck T1 is assigned from 08:00 to 12:00
* **When** the dispatcher assigns T1 to another run from 10:00 to 13:00
* **Then** the overlapping assignment is rejected

### US-13.3 - Build a manifest

#### Scenario: Build a manifest
* **Given** verified shipments exist for the route's two stores
* **When** the clerk assigns them to their store stops
* **Then** the manifest lists both shipments grouped in stop order

### Scenario: Include loading in overlap
* **Given** truck T1 is busy until 08:30
* **When** dispatch assigns another run loading at 08:00 and leaving at 09:00
* **Then** 400 conflict is returned because loading overlaps the first run

### Scenario: Reject an overloaded truck
* **Given** truck limit is 1000 kg and current shipment load is 900 kg
* **When** dispatch adds 200 kg
* **Then** 400 is returned and the assignment is not saved

### Scenario: Reject invalid stop time
* **Given** a run ends at 12:00
* **When** dispatch saves a stop ending at 12:15
* **Then** 400 is returned and the run remains unchanged

### Scenario: Permit adjacent intervals
* **Given** a completed run returns at 12:00
* **When** another run starts loading at 12:00
* **Then** the assignment passes the overlap check if all other checks pass

### Scenario: Enforce Feature 13 role and record scope
* **Given** each allowed and forbidden role from this feature's API table and two records in different warehouse/customer/assignment scopes
* **When** each role opens the screen, invokes every listed action, and calls every listed API directly
* **Then** permitted in-scope operations follow their success response, forbidden operations return 403, missing sign-in returns 401, and allowed roles requesting another scope receive 404 without a write
* **And** the UI hides forbidden links and disables forbidden actions, and never shows fields outside the permitted response scope

## Data Ownership & Isolation

Dispatch owns trucks, runs, stops and shipment assignments. Dispatch staff manage runs. Drivers read their own manifests. Shipping retains shipment ownership. The API checks scope before returning or changing records.

## API Requirements

All listed roles require an active account. Manager access is across warehouses; all other staff roles are limited to workers.warehouseId. Purchasing clerk and dispatcher use the office clerk role. Customers use only Feature 17 routes. Fields not listed as input are rejected, including identity and role overrides. The server sets actor and timestamps.

Every endpoint below uses the same error shape `{"message":"Human-readable explanation."}`. Invalid input, unknown barcode, insufficient stock, or invalid workflow state returns `400`. Missing/expired sign-in returns `401`. A role forbidden from the operation returns `403` before record lookup. An allowed role requesting a missing or out-of-scope record returns `404`. Concurrent edit/claim or a reused operation reference with a different request returns `409`. An unexpected server failure returns `500` with a general error and rolls back writes. Collections contain only permitted records, even when a caller supplies another warehouse/customer filter. A matching committed operation reference returns its original result, with no repeated writes.

| Method | Endpoint | Allowed roles | Scope | Input or action | Success |
|--------|----------|------|------|-----------------|---------|
| `GET` | `/api/trucks` | Manager, office clerk, shipping clerk, driver | Staff warehouse runs; driver only own assigned run/manifest, no other stops or supplier cost | list active trucks | 200 · trucks |
| `POST` | `/api/trucks` | Manager | Assigned warehouse records only truck master | truck identifier | 201 · truck |
| `PATCH` | `/api/trucks/{id}` | Manager | Assigned warehouse records only truck master | identifier active | 200 · truck |
| `GET` | `/api/delivery-runs` | Manager, office clerk, shipping clerk, driver | Staff warehouse runs; driver only own assigned run/manifest, no other stops or supplier cost | date filter or assigned runs | 200 · runs |
| `POST` | `/api/delivery-runs` | Manager, office clerk | Assigned warehouse records only plans and manifest assignments | date start end driverId truckId stops | 201 · run |
| `PATCH` | `/api/delivery-runs/{id}` | Manager, office clerk | Assigned warehouse records only plans and manifest assignments | changed predeparture run fields | 200 · run |
| `POST` | `/api/delivery-runs/{id}/shipments` | Manager, office clerk | Assigned warehouse records only plans and manifest assignments | stopId shipmentId | 201 · assignment |
| `GET` | `/api/delivery-runs/{id}/manifest` | Manager, office clerk, shipping clerk, driver | Staff warehouse runs; driver only own assigned run/manifest, no other stops or supplier cost | view stops and shipment totals | 200 · manifest |

Validation returns `400`. Missing sign-in returns `401` on protected routes. A role without the operation permission receives `403`. Missing or out-of-scope records return `404`. Error example: `{"message":"The truck or driver already has a run at that time."}`.

Example for `POST /api/delivery-runs/{id}/shipments`.

Request: `{"stopId":5,"shipmentId":17}`

Response: `{"runId":2,"stopId":5,"shipmentId":17}`

| Method | Endpoint | Allowed roles | Scope | Input or action | Success |
|---|---|---|---|---|---|
| POST | `/api/delivery-runs/{id}/load` | Manager, shipping clerk, driver | Only assigned warehouse run; driver only own run | shipment or tub scans | 200 loaded run |
| POST | `/api/delivery-runs/{id}/complete` | Manager, shipping clerk, driver | Only assigned warehouse run; driver only own run | actual return time | 200 completed run |

## Screen Requirements

Selection lists support search and status filtering, selecting a row, and opening its detail. Add opens an empty form. Save validates required fields and returns to the list; Cancel returns without saving. Deactivate retains history and checks references. Loading shows "Loading...", empty shows "No records to show.", and failed requests keep entered values with the API message. Actions are enabled only for the roles listed in the API table.

### View: Dispatch

- Route: `/dispatch`
- Fields: Run date, start and end, driver, truck, ordered stops, shipments, Loading start, Return time, Stop arrival, Stop departure, Shipping door, Max load kg, Load kg.
- Actions: Save truck, Save run, Assign shipment, View manifest.
- [Screen image](../docs/ui/dispatch.png) · [Screen flow](../docs/ui/index.html#dispatch)

### View: Load Truck

- Route: `/load-scan`
- Fields: Run, Shipping door scan, Shipment or tub scan.
- Actions: Confirm loaded, Mark run loaded.
- [Screen image](../docs/ui/load-scan.png) · [Screen flow](../docs/ui/index.html#load-scan)

### View: Run Manifest

- Route: `/manifest`
- Fields: Read-only results shown in the image.
- Actions: Print manifest, Load truck.
- [Screen image](../docs/ui/manifest.png) · [Screen flow](../docs/ui/index.html#manifest)

### View: Dispatch Selection

- Route: `/dispatch-list`
- Fields: Search, Status.
- Actions: Select a row, Open, Add / start.
- [Screen image](../docs/ui/dispatch-list.png) · [Screen flow](../docs/ui/index.html#dispatch-list)

## Definition of Done

- [ ] Check the Gherkin acceptance scenarios and the edge case above.
- [ ] Verify access through the UI and direct API requests.
- [ ] Check that the screen fields and API results support SC-001.

## Out of Scope

- Automatic route optimization and volume/pallet-based load planning.
