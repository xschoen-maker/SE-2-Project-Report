# Feature: Billable Expenses

## Header

**Feature ID** 7  
**Assignment branch** `invoicing-system`  
**Status** Draft  
**Created** 2026-12-01  
**Input** Record money spent on a customer’s behalf so it can appear on an invoice.

**Depends on** [Employee Access](feature-2-employee-access.md), [Projects](feature-4-projects.md)

## User Stories

- **US-7.1** As a back-office worker, I want to enter customer expenses so I can include them in the next invoice.

## Functional Requirements

- **FR-001** The owner and back-office staff MUST be able to add and correct a billable expense with a project, date, description, and amount in dollars and cents. They MUST be able to remove an unbilled expense entered in error.
- **FR-002** The system MUST make unbilled expenses available for the project’s invoice. A billed expense MUST stay linked to its issued invoice and be read-only.

## Assumptions

- Back-office staff enter expenses in US dollars. Saving a billable expense makes it ready for invoicing.

## Edge Cases

- Reject blank descriptions, nonpositive amounts, amounts with more than two decimal places, and future dates.

## Success Criteria

- A $45 expense can be saved under the correct project and appears at $45 during invoice preview.

## Key Entities

- **Expense** records a cost incurred for a customer project.

## Initial Data Model

### Expense

| Field | Type | Rules |
| --- | --- | --- |
| `id` | Integer | PK |
| `projectId` | Integer | FK |
| `expenseDate` | Date | Required |
| `description` | Text | Required |
| `amount` | Decimal | Required. Positive US dollar amount with at most two decimal places |
| `invoiceLineId` | Integer | optional FK |

## Gherkin AC

### Scenario: Include a project expense

- **Given** An authorized worker saved an unbilled $45 expense for Project A
- **When** The worker previews Project A’s invoice for the expense’s billing period
- **Then** The expenses section shows the date, description, and $45 amount

## Data Ownership

The owner and back-office staff maintain expenses. The invoice feature assigns the invoice line when an expense is billed.

## API Requirements

| Method and route | Access | Purpose |
| --- | --- | --- |
| `GET /api/expenses` | Owner, back office | List expenses by project and billed status |
| `POST /api/expenses`<br>`PATCH /api/expenses/{id}` | Owner, back office | Save an unbilled expense |
| `DELETE /api/expenses/{id}` | Owner, back office | Remove an unbilled expense |

Return an error for invalid input, a missing sign-in, or insufficient access.

## Screen Requirements

- **Expenses** shows a project selector, date, description, and amount fields, with a list that shows billed status. Show Edit and Remove for unbilled expenses.

## Definition of Done

- [ ] Verify project filtering, amount validation, removal before billing, and the $45 expense on the correct invoice.

## Out of Scope

- Receipt uploads and reimbursing employees.
