# Feature: Time Entry and Review

## Header

**Feature ID** 6  
**Assignment branch** `invoicing-system`  
**Status** Draft  
**Created** 2026-12-01  
**Input** Collect time daily and review it before billing.

**Depends on** [Company Settings](feature-1-company-settings.md), [Employee Access](feature-2-employee-access.md), [Project Roles and Rates](feature-5-project-roles-and-rates.md)

## User Stories

- **US-6.1** As an employee, I want to record my work each day and see when an entry is missing so I can keep my time up to date.
- **US-6.2** As a back-office worker, I want to review or enter missing time so billing can use complete records.

## Functional Requirements

- **FR-001** Employees MUST be able to save their own time by selecting a work date, a project and role they were assigned to on that date, and entering hours. The system MUST allow time to be split across projects and roles on one day.
- **FR-002** The system MUST show a reminder for each past weekday in the current billing period on which an active employee had a project assignment but has no time entry. Saving time for that date MUST clear its reminder. The owner and back-office staff MUST be able to view missing dates by employee.
- **FR-003** The owner and back-office staff MUST be able to add missing time for an employee, review pending entries, and either approve them or return them for correction.
- **FR-004** Staff MUST provide a reason when returning an entry. Employees MUST be able to edit their own pending or returned entries and see the reason for a return. An approved, unbilled entry MUST be returned before it can be changed. New and corrected entries MUST be pending until approved, and approval MUST save the project-role rate for billing.
- **FR-005** Time entries used on an issued invoice MUST remain locked.
- **FR-006** Saving time MUST reject future work dates, dates outside the assignment or project’s work dates, and nonpositive hours. A single employee’s total hours across all entries on one date MUST be no more than 24.
- **FR-007** Employees MUST be able to remove their own pending or returned entries entered in error. Back-office staff and the owner MUST be able to do the same for any employee.

## Assumptions

- Reminders use weekdays as expected workdays. Back-office staff perform the review, with the owner able to do the same work. Saving an entry places it in the review queue.

## Edge Cases

- If an employee selects a new work date or project, clear any selected role that no longer applies. If saving would bring the day’s total above 24 hours, show the existing hours and keep the entered values available for correction.

## Success Criteria

- An employee can record time under the selected project role. A reviewer can approve the entry and see the saved rate.

## Key Entities

- **TimeEntry** records one employee’s hours on one project role for one date.

## Initial Data Model

### TimeEntry

| Field | Type | Rules |
| --- | --- | --- |
| `id` | Integer | PK |
| `employeeId` | Integer | FK |
| `projectId` | Integer | FK |
| `projectRoleId` | Integer | FK |
| `workDate` | Date | Required |
| `hours` | Decimal | Required. Positive, with a maximum daily total of 24 per employee |
| `status` | Enum | pending, returned, or approved |
| `enteredByEmployeeId` | Integer | FK |
| `reviewedByEmployeeId` | Integer | optional FK |
| `returnReason` | Text | Required when returned |
| `approvedHourlyRate` | Decimal | optional |
| `invoiceLineId` | Integer | optional FK |

## Gherkin AC

### Scenario: Enter missing time

- **Given** A back-office worker knows an employee worked six hours in an assigned role on Monday
- **When** The worker records the missing time for the employee
- **Then** The entry is pending and shows who entered it

### Scenario: Approve an entry

- **Given** A pending entry has six hours and the project-role rate is $120 per hour
- **When** A back-office reviewer approves the entry
- **Then** The entry is available for billing at $120 per hour

### Scenario: Show a missing-time reminder

- **Given** An assigned employee has no entry for a weekday that has ended in the current billing period
- **When** The employee opens My Time
- **Then** The screen shows the missing date

### Scenario: Correct returned time

- **Given** A reviewer returned a six-hour entry with a reason
- **When** The employee changes it to five hours and saves it
- **Then** The corrected entry returns to the pending review list and stays out of the invoice until approved

### Scenario: Reject an impossible daily total

- **Given** An employee has already entered 20 hours for one date
- **When** The employee tries to add six hours for another role on that date
- **Then** The system rejects the new entry and keeps the existing entries

## Data Ownership

Employees view their own time and edit their pending or returned entries. Back-office staff and the owner can enter, correct, and review time for all employees, subject to the same date, status, and hours rules. Invoicing links each billed entry to its invoice line.

## API Requirements

| Method and route | Access | Purpose |
| --- | --- | --- |
| `GET /api/time-entries` | Staff | List permitted entries by date, employee, or status |
| `POST /api/time-entries`<br>`PATCH /api/time-entries/{id}` | Staff | Save permitted pending or returned time |
| `DELETE /api/time-entries/{id}` | Staff | Remove a permitted pending or returned entry |
| `POST /api/time-entries/{id}/review` | Owner, back office | Approve or return an eligible entry |
| `GET /api/time-reminders` | Staff | Show missing weekdays for the signed-in user. Only the owner or back office may look up another employee |

Return an error for invalid input, a missing sign-in, or insufficient access.

## Screen Requirements

- **My Time** shows missing days, defaults the work date to today, and lists projects and roles available on the selected date. Show existing entries, their status, and any reason for return. Offer Edit and Remove for pending or returned entries.
- **Time Review** shows employee, project, date, and status filters, missing dates for the selected employee, and Add missing time, Approve, and Return actions. Staff can edit or remove pending and returned entries from this screen.

## Definition of Done

- [ ] Check employee-only visibility, reminders clearing after entry, hours split across roles, correction after return, and locking after billing.

## Out of Scope

- Punch clocks, payroll calculations, holiday calendars, and email or text reminders.
