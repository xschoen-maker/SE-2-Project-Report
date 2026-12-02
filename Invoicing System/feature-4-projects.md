# Feature: Projects

## Header

**Feature ID** 4  
**Assignment branch** `invoicing-system`  
**Status** Draft  
**Created** 2026-12-01  
**Input** Record what the company is working on and who sponsors each project.

**Depends on** [Customers](feature-3-customers.md)

## User Stories

- **US-4.1** As the owner, I want to set up a customer project so staff can be assigned and invoice it under the correct contract terms.

## Functional Requirements

- **FR-001** The owner MUST be able to save a project name, customer, start date, estimated end date, sponsor name and contact information, and original budget.
- **FR-002** The owner MUST be able to enter a revised budget while keeping the original budget visible.
- **FR-003** The owner MUST be able to set project billing terms in whole days when the contract differs from the customer’s default. The effective terms MUST be shown before invoicing.
- **FR-004** The owner MUST be able to close a finished project by recording its last work date. Staff MUST still be able to enter missing time for dates worked through that date and invoice the remaining eligible time and expenses.

## Assumptions

- A project belongs to one customer. The system keeps the original and current revised budget. The estimated end date is for planning. The recorded last work date determines when time entry stops.

## Edge Cases

- Reject an estimated end date before the start date, negative budgets, and a billing-term override that is zero, negative, or fractional.
- Reject a last work date in the future or changes that would put an existing time entry outside the project’s work dates.

## Success Criteria

- A saved project shows its customer, sponsor, dates, budgets, and effective billing terms.

## Key Entities

- **Project** records the customer engagement and its budget and billing terms.

## Initial Data Model

### Project

| Field | Type | Rules |
| --- | --- | --- |
| `id` | Integer | PK |
| `customerId` | Integer | FK |
| `name` | Text | Required |
| `startDate` | Date | Required |
| `estimatedEndDate` | Date | Required |
| `lastWorkDate` | Date | Optional until closed. From the start date through today |
| `sponsorName` | Text | Required |
| `sponsorEmail` | Text | Required |
| `sponsorPhone` | Text | optional |
| `initialBudget` | Decimal | Required |
| `revisedBudget` | Decimal | optional |
| `billingTermDaysOverride` | Integer | optional |

## Gherkin AC

### Scenario: Revise a project budget

- **Given** A saved project has an original budget of $10,000
- **When** The owner saves a revised budget of $12,000
- **Then** The project shows both amounts

### Scenario: Use contract terms

- **Given** The customer has 30-day terms
- **When** The owner saves 15-day terms for a project
- **Then** The project shows 15 days as its effective terms

### Scenario: Bill remaining time after a project closes

- **Given** A project closed on November 20 with approved time from November 19
- **When** A billing worker previews the project’s next invoice
- **Then** The approved unbilled time is still available for invoicing

## Data Ownership

The owner maintains projects. Back-office staff can view projects for billing. Employees can view the name and roles of projects assigned to them.

## API Requirements

| Method and route | Access | Purpose |
| --- | --- | --- |
| `GET /api/projects` | Staff | List projects and show details allowed by access level |
| `POST /api/projects`<br>`PATCH /api/projects/{id}` | Owner | Save a project, update its details, or close it |

Return an error for invalid input, a missing sign-in, or insufficient access.

## Screen Requirements

- **Projects** shows a project list and a form with a customer selector, sponsor contact fields, dates, budgets, and billing terms. Show whether a project is open or closed, and let the owner set its last work date.

## Definition of Done

- [ ] Verify project selection for staffing and billing, and test budget changes, terms, and billing after close.

## Out of Scope

- Project scheduling and budget approval workflows.
