# Feature: Employee Access

## Header

**Feature ID** 2  
**Assignment branch** `invoicing-system`  
**Status** Draft  
**Created** 2026-12-01  
**Input** Give staff access to the screens and records they need.

## User Stories

- **US-2.1** As an employee, I want to sign in with my work account so I can record my own time.
- **US-2.2** As the owner, I want to manage employee access so staff can do their jobs and only see the records they need.

## Functional Requirements

- **FR-001** The owner MUST be able to add, edit, and deactivate employee accounts with a name, title, and unique work email.
- **FR-002** Staff MUST sign in with their work email and password and be able to sign out. Except for sign-in, staff screens and API operations MUST require an active account and a valid session. Signing out or deactivating an account MUST end its access while preserving its time records. Passwords MUST be stored as hashes.
- **FR-003** Employees MUST be limited to their own time and assigned project information. Back-office staff MUST have access to customer records, project information, time review, expenses, and invoices. The owner MUST have access to all features. The same permissions MUST apply to screens and direct API requests.

## Assumptions

- The first owner account is set up before staff start using the system. An employee’s job title, project role, and system access level are separate.

## Edge Cases

- Reject a duplicate work email regardless of capitalization. Keep a deactivated employee’s historical records available to authorized staff and exclude the account from new assignments.

## Success Criteria

- Employees can sign in and view their own entries. A direct request for another employee’s entries is denied.

## Key Entities

- **Employee** stores the staff member’s basic details and system access level.

## Initial Data Model

### Employee

| Field | Type | Rules |
| --- | --- | --- |
| `id` | Integer | PK |
| `companyId` | Integer | FK |
| `name` | Text | Required |
| `title` | Text | Required |
| `workEmail` | Text | unique |
| `passwordHash` | Text | Required |
| `accessLevel` | Enum | employee, backOffice, or owner |
| `active` | Boolean | Required |

## Gherkin AC

### Scenario: Sign in and sign out

- **Given** A staff member has an active account
- **When** The staff member signs in with their work email and password and later signs out
- **Then** The assigned screens are available during the session and require sign-in again afterward

### Scenario: Block access to another employee’s time

- **Given** An employee is signed in without back-office or owner access
- **When** The employee requests a coworker’s time entries
- **Then** The system denies the request

### Scenario: Deactivate an account

- **Given** An employee has saved time entries
- **When** The owner deactivates the employee’s account
- **Then** The employee loses access and the saved entries remain available to authorized staff

## Data Ownership

The owner maintains employee accounts. Staff can view their own account details. Credentials and account management endpoints are restricted.

## API Requirements

| Method and route | Access | Purpose |
| --- | --- | --- |
| `POST /api/sign-in` | Active account credentials | Start a session |
| `POST /api/sign-out` | Signed-in staff | End the current session |
| `GET /api/employees`<br>`POST /api/employees` | Owner | List or add employee accounts |
| `PATCH /api/employees/{id}` | Owner | Edit or deactivate an account |

Return an error for invalid input, a missing sign-in, or insufficient access.

## Screen Requirements

- **Sign in** asks for work email and password and shows an error if sign-in fails.
- **Employees** lets the owner choose an employee from a list, edit their details, or deactivate their account.

## Definition of Done

- [ ] Verify sign-in, deactivation, and access for each of the three access levels.

## Out of Scope

- Payroll, benefits, tax withholding, and storing home addresses or government IDs.
