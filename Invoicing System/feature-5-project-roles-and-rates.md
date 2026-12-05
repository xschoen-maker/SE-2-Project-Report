# Feature: Project Roles and Rates

## Header

**Feature ID** 5  
**Assignment branch** `invoicing-system`  
**Status** Draft  
**Created** 2026-12-01  
**Input** Assign employees to project roles and set what the customer pays per hour.

**Depends on** [Employee Access](feature-2-employee-access.md), [Projects](feature-4-projects.md)

## User Stories

- **US-5.1** As the owner, I want to set a rate for each role on a project so the customer is billed at the agreed rate.
- **US-5.2** As an employee, I want to choose the role I worked in so my hours are billed correctly.

## Functional Requirements

- **FR-001** The owner MUST be able to add a role with a unique name and a standard hourly rate, and update the standard rate. Standard and project hourly rates MUST be zero or greater. Updating the standard rate MUST leave existing project rates as saved.
- **FR-002** The owner MUST be able to add a role to a project and set its hourly rate. The standard rate MUST be offered as the starting value.
- **FR-003** The owner MUST be able to assign an active employee to multiple roles on a project and set a start date for each assignment. Assignments for the same employee and project role MUST have non-overlapping dates.
- **FR-004** When time is approved, the current project-role rate MUST be saved on the time entry. Later rate changes MUST leave approved entries and issued invoices at their saved rates.
- **FR-005** The owner MUST be able to end an assignment without removing its history. An employee MUST be able to select that role when entering time for a work date within the assignment and project work dates.

## Assumptions

- Project rates are entered in dollars per hour. The owner sets rates and assignments. Time uses the rate in effect when it is approved.

## Edge Cases

- The same role can cost different amounts on two projects. Changing one project’s rate MUST leave the other project’s rate unchanged.
- If the owner adds a role that is already on the project, direct them to the existing rate.
- Reject an assignment end date before its start date or an end date that would exclude existing time recorded under the assignment.

## Success Criteria

- One person can log work as a project manager and as a developer at two different rates on the same project.

## Key Entities

- **Role** stores the role name and standard rate.
- **ProjectRole** stores a role and its rate for one project.
- **ProjectRoleAssignment** links a project role to an employee.

## Initial Data Model

### Role

| Field | Type | Rules |
| --- | --- | --- |
| `id` | Integer | PK |
| `name` | Text | unique |
| `standardRate` | Decimal | Required |

### ProjectRole

| Field | Type | Rules |
| --- | --- | --- |
| `id` | Integer | PK |
| `projectId` | Integer | FK |
| `roleId` | Integer | FK |
| `hourlyRate` | Decimal | Required |

The projectId and roleId combination is unique.

### ProjectRoleAssignment

| Field | Type | Rules |
| --- | --- | --- |
| `id` | Integer | PK |
| `projectRoleId` | Integer | FK |
| `employeeId` | Integer | FK |
| `startDate` | Date | Required. First day of the assignment |
| `endDate` | Date | Optional. Last day of the assignment |

Date ranges for the same project role and employee cannot overlap.

## Gherkin AC

### Scenario: Assign two roles

- **Given** A project has developer and project manager roles with distinct rates
- **When** The owner assigns both roles to one employee
- **Then** The employee can select either role when entering time for that project

### Scenario: End a project role assignment

- **Given** An employee’s developer assignment ends on November 20
- **When** The employee selects a work date of November 21
- **Then** The developer role is unavailable for that date and earlier time stays on record

## Data Ownership

The owner manages roles, rates, and assignments. Employees see their assigned role names. The owner and back-office staff can read rates for time review and billing.

## API Requirements

| Method and route | Access | Purpose |
| --- | --- | --- |
| `GET /api/roles`<br>`POST /api/roles` | Owner | List or add standard roles |
| `PATCH /api/roles/{id}` | Owner | Update a role’s standard rate |
| `GET /api/projects/{id}/roles` | Staff | List roles available for the selected work date and include rates for authorized staff |
| `POST /api/projects/{id}/roles`<br>`PATCH /api/project-roles/{id}` | Owner | Add a role to a project or update its rate |
| `POST /api/project-roles/{id}/assignments` | Owner | Assign an employee |
| `PATCH /api/project-role-assignments/{id}` | Owner | Record the last day of an assignment |

Return an error for invalid input, a missing sign-in, or insufficient access.

## Screen Requirements

- **Project roles** has project, role, and employee selectors, a Rate field, assignment dates, and Add assignment and End assignment actions. The owner can add roles and edit standard rates from the same screen.

## Definition of Done

- [ ] Verify two roles for one employee, project-specific rates, overlapping assignment validation, and date-based role selection.

## Out of Scope

- Employee pay rates and automatic price changes.
