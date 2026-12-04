# ADR-0007: MySQL and Sequelize persistence

**Status:** Accepted  
**Date:** 2026-12-04  
**Deciders:** Warehouse course project

## Context

Orders, stock balances and history must be updated together.

## Decision

Use MySQL InnoDB tables through the starter Sequelize library. Foreign keys preserve references and unique keys enforce barcode, balance, run-date and operation-reference uniqueness. Currency uses DECIMAL. Migrations preserve existing IDs and move company/customer ownership without copying duplicate master records.

## Consequences

Transactions and explicit row locks are needed for concurrent stock operations.

## Alternatives considered

Flat files cannot safely coordinate multi-record writes from several workers.

## Related artifacts

[Feature index](../../features/README.md) and [Quality attributes](../nfr/quality-attributes.md).
