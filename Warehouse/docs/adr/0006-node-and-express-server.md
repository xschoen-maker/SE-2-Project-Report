# ADR-0006: Node and Express server

**Status:** Accepted  
**Date:** 2026-12-04  
**Deciders:** Warehouse course project

## Context

The starter uses JavaScript on both sides.

## Decision

Keep Node and Express with shared validation, session/role checks, and feature routes. Keep business rules in the server so direct HTTP requests receive the same checks as screens.

## Consequences

One server handles requests and the daily order job. Code remains in the starter structure.

## Alternatives considered

A second backend language would add setup with no required benefit.

## Related artifacts

[Feature index](../../features/README.md) and [Quality attributes](../nfr/quality-attributes.md).
