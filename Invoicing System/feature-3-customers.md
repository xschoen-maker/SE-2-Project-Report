# Feature: Customers

## Header

**Feature ID** 3  
**Assignment branch** `invoicing-system`  
**Status** Draft  
**Created** 2026-12-01  
**Input** Keep customer accounts and billing contacts in one place.

**Depends on** [Employee Access](feature-2-employee-access.md)

## User Stories

- **US-3.1** As a back-office employee, I want to maintain customer billing details so invoices use the right information.

## Functional Requirements

- **FR-001** The system MUST assign each customer a unique account number and keep it when customer details change.
- **FR-002** Authorized staff MUST be able to save a customer’s name, office address, billing email, main contact name, phone and email, and default billing terms in days.
- **FR-003** The system MUST let the owner select a saved customer when setting up a project. Updated billing details MUST be used when issuing new invoices. The saved billing email MUST be available to staff preparing a customer’s invoice.

## Assumptions

- Each customer has one primary office address and one main contact. An individual project can override the customer’s default billing terms.

## Edge Cases

- Reject missing customer name or billing address and billing terms that are zero, negative, or fractional.
- If two customers have similar names, show the account number and address to help the owner choose the right record.

## Success Criteria

- Staff can find a saved customer by name or account number and use that record when setting up a project.

## Key Entities

- **Customer** represents a client and holds its billing details and main contact.

## Initial Data Model

### Customer

| Field | Type | Rules |
| --- | --- | --- |
| `id` | Integer | PK |
| `companyId` | Integer | FK |
| `accountNumber` | Text | unique |
| `name` | Text | Required |
| `officeAddress` | Text | Required |
| `billingEmail` | Text | Required |
| `mainContactName` | Text | Required |
| `mainContactPhone` | Text | Required |
| `mainContactEmail` | Text | Required |
| `billingTermDays` | Integer | Required |

## Gherkin AC

### Scenario: Save a customer for billing

- **Given** A new customer has a billing address and 30-day terms
- **When** A back-office employee saves the customer and opens project setup
- **Then** The customer is available by its assigned account number and its default terms are 30 days

## Data Ownership

The owner and back-office staff maintain customer accounts. Project and invoice features use the saved customer details. Customer contact and billing records are limited to the owner and back-office staff.

## API Requirements

| Method and route | Access | Purpose |
| --- | --- | --- |
| `GET /api/customers` | Owner, back office | Find customers by name or account number |
| `POST /api/customers`<br>`PATCH /api/customers/{id}` | Owner, back office | Add or update customer details |

Return an error for invalid input, a missing sign-in, or insufficient access.

## Screen Requirements

- **Customers** shows a searchable name and account number list. Selecting a customer opens the address, contact, and terms form.

## Definition of Done

- [ ] Verify automatic account numbers, customer selection from project setup, and validation of billing terms.

## Out of Scope

- Customer sign-in and customer relationship management.
