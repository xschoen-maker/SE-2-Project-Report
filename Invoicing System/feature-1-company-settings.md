# Feature: Company Settings

## Header

**Feature ID** 1  
**Assignment branch** `invoicing-system`  
**Status** Draft  
**Created** 2026-12-01  
**Input** Maintain the consulting company’s invoice and contact details.

## User Stories

- **US-1.1** As the owner, I want to update our company details so new invoices show the right sender and payment instructions.

## Functional Requirements

- **FR-001** The owner MUST be able to save the company name, mailing address, website URL, phone, and email.
- **FR-002** The owner MUST be able to save a check payable-to name and remit-to address, plus wire instructions.
- **FR-003** New invoices MUST use the current company details and payment instructions. Issued invoices MUST keep the details they were issued with.
- **FR-004** The owner MUST set the first billing period’s start date before staff enter time or prepare invoices. Each period includes its start date and the next 13 calendar days. The first start date MUST be locked once the first invoice is issued.

## Assumptions

- The system serves one consulting company. The website URL is optional. The check remit-to address may differ from the company mailing address.

## Edge Cases

- If required payment instructions are missing, show which details are needed before an invoice can be issued.
- If the owner tries to change the first billing period after issuing an invoice, explain that the existing invoice calendar is locked.

## Success Criteria

- A new invoice shows the saved company name, address, and both payment options.

## Key Entities

- **Company** holds business contact information and instructions for receiving payment.

## Initial Data Model

### Company

| Field | Type | Rules |
| --- | --- | --- |
| `id` | Integer | PK |
| `name` | Text | Required |
| `mailingAddress` | Text | Required |
| `websiteUrl` | Text | optional |
| `phone` | Text | Required |
| `email` | Text | Required |
| `checkPayee` | Text | Required |
| `remitToAddress` | Text | Required |
| `wireInstructions` | Text | Required |
| `firstBillingPeriodStart` | Date | Required before time entry and billing |

## Gherkin AC

### Scenario: Use the saved remit-to address

- **Given** The owner saved a remit-to address different from the company mailing address
- **When** Billing staff preview a new invoice
- **Then** The company address appears in the header and the remit-to address appears under check payment

## Data Ownership

The owner maintains company settings. The invoice feature copies the payment instructions into each issued invoice. The company settings screen and API are owner-only.

## API Requirements

| Method and route | Access | Purpose |
| --- | --- | --- |
| `GET /api/company` | Owner | View company settings |
| `PATCH /api/company` | Owner | Save company settings |

Return an error for invalid input, a missing sign-in, or insufficient access.

## Screen Requirements

- **Company settings** shows company contact fields, payment instructions, and the first billing period’s start date, with a Save action and messages for missing required fields.

## Definition of Done

- [ ] Verify both payment options on an invoice preview and confirm an employee cannot open company settings.

## Out of Scope

- Sending or processing check or wire payments.
