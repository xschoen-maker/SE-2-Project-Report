# Feature: Invoices

## Header

**Feature ID** 8  
**Assignment branch** `invoicing-system`  
**Status** Draft  
**Created** 2026-12-01  
**Input** Create and retain customer invoices every two weeks.

**Depends on** [Company Settings](feature-1-company-settings.md), [Customers](feature-3-customers.md), [Projects](feature-4-projects.md), [Time Entry and Review](feature-6-time-entry-and-review.md), [Billable Expenses](feature-7-billable-expenses.md)

## User Stories

- **US-8.1** As a back-office worker, I want to generate an invoice from reviewed time and recorded expenses so I can bill a customer every two weeks.
- **US-8.2** As a back-office worker, I want to retrieve a copy of an issued invoice and record when it was sent so I can resend it if needed.

## Functional Requirements

- **FR-001** The system MUST let billing staff preview an invoice for a project and a scheduled 14-day billing period. It MUST include that project’s approved, unbilled time and unbilled expenses through the period end, and flag eligible entries dated before the period as carryovers.
- **FR-002** Each service line MUST show the role, description, hourly rate, hours, and total. The system MUST group time with the same role and approved rate, multiply the total hours for that line by the rate, and exclude employee names from the invoice. The role name MUST be the default description, which billing staff may change before issue.
- **FR-003** Each expense line MUST show the expense date, description, and amount. The invoice total MUST equal the sum of the service and expense lines. The system MUST round each service line to cents.
- **FR-004** The issued invoice MUST show a unique invoice number, invoice date, billing period, company and customer names and addresses, customer account number, project name, project sponsor, billing terms, due date, and check and wire instructions. The due date MUST be the invoice date plus the effective project or customer term in calendar days.
- **FR-005** Issuing the invoice MUST save its details and link every included entry to its invoice line in one operation. The system MUST issue at most one invoice per project and period, after that period ends. If the preview’s billable entries, amounts, or billing details change before issue, the system MUST ask staff to refresh the preview.
- **FR-006** Billing staff MUST be able to find an issued invoice by number, customer, or project, download its PDF, and record when it was sent. The invoice list MUST show whether it has been sent. The send date MUST be on or after the invoice date and cannot be in the future.

## Assumptions

- Billing staff issue one invoice per project per two-week period. Staff can use the customer’s saved billing email to send or resend the PDF outside the system. The system keeps the most recent send date. Late time goes on the next invoice once it is approved.
- The company uses one shared two-week billing calendar for invoices and time reminders. The owner chooses the first period’s start date before use.

## Edge Cases

- If there are no billable entries, show an empty preview and prevent issue. If pending or returned time exists through the period end, show a warning and exclude it. If required payment instructions are missing, show what needs to be entered before issue.

## Success Criteria

- Six hours at $120 per hour and a $45 expense produce a $765 invoice. The invoice can be found by its number and the same entries cannot be billed again.

## Key Entities

- **Invoice** holds the issued bill, printed details, dates, and total.
- **InvoiceLineItem** holds the billed service or expense amounts.

## Initial Data Model

### Invoice

| Field | Type | Rules |
| --- | --- | --- |
| `id` | Integer | PK |
| `invoiceNumber` | Text | unique |
| `projectId` | Integer | FK |
| `periodStart` | Date | Required |
| `periodEnd` | Date | Required |
| `invoiceDate` | Date | Required |
| `billingTermDays` | Integer | Required |
| `dueDate` | Date | Required |
| `companyName` | Text | Required |
| `companyAddress` | Text | Required |
| `customerName` | Text | Required |
| `customerAddress` | Text | Required |
| `customerAccountNumber` | Text | Required. Copied from the customer record when issued |
| `projectName` | Text | Required |
| `sponsorName` | Text | Required |
| `checkPayee` | Text | Required |
| `remitToAddress` | Text | Required |
| `wireInstructions` | Text | Required |
| `totalAmount` | Decimal | Required |
| `sentDate` | Date | optional |

The projectId and periodStart combination is unique.

### InvoiceLineItem

| Field | Type | Rules |
| --- | --- | --- |
| `id` | Integer | PK |
| `invoiceId` | Integer | FK |
| `type` | Text | service or expense |
| `description` | Text | Required |
| `roleName` | Text | service line only |
| `hourlyRate` | Decimal | service line only |
| `hours` | Decimal | service line only |
| `expenseDate` | Date | expense line only |
| `lineTotal` | Decimal | Required |

## Gherkin AC

### Scenario: Issue a two-week invoice

- **Given** A project has six approved unbilled hours at $120 and a $45 unbilled expense for the period
- **When** Billing staff issue the invoice
- **Then** The service line is $720, the expense line is $45, the invoice total is $765, and the entries are marked billed

### Scenario: Prevent duplicate billing

- **Given** The selected time was billed after an invoice preview was opened
- **When** Billing staff try to issue from the older preview
- **Then** The system blocks issue and asks staff to refresh the preview

### Scenario: Apply contract payment terms

- **Given** The project has 15-day terms and the invoice date is December 1
- **When** Billing staff issue the invoice
- **Then** The due date shown is December 16

### Scenario: Recover a lost invoice

- **Given** An invoice was issued and the customer’s address has since changed
- **When** Billing staff find the invoice by its number and download it again
- **Then** The PDF shows the original address, invoice number, and total

## Data Ownership

The owner and back-office staff can preview, issue, download, and mark invoices sent. Issued invoice details are kept as recorded at issue. Time entries and expenses keep their links to issued invoice lines.

## API Requirements

| Method and route | Access | Purpose |
| --- | --- | --- |
| `POST /api/invoices/preview` | Owner, back office | Calculate the invoice from project and billing period |
| `POST /api/invoices` | Owner, back office | Issue the preview and link its time and expenses |
| `GET /api/invoices`<br>`GET /api/invoices/{id}/print` | Owner, back office | Search by number, customer, or project and retrieve the invoice PDF |
| `PATCH /api/invoices/{id}/sent` | Owner, back office | Record the send date |

Return an error for invalid input, a missing sign-in, or insufficient access.

## Screen Requirements

- **Prepare invoice** has project and period selectors, a preview with services, expenses and totals, and an Issue invoice action. Show the billing email and warnings for work awaiting review or carried over.
- **Invoices** shows invoice number, customer, project, dates, total, and sent status, with Download PDF and Mark sent actions.

## Definition of Done

- [ ] Check the $765 example, due date, duplicate prevention, carryovers, saved payment instructions, and recovery of an unchanged invoice after issue.

## Out of Scope

- Payment processing, automatically sending invoices, and tracking payments received.
