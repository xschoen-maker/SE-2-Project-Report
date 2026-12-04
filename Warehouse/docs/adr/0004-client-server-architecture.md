# ADR-0004: Client server architecture

**Status:** Accepted  
**Date:** 2026-12-04  
**Deciders:** Warehouse course project

## Context

Staff work in the office, warehouse floor and delivery route.

## Decision

Use one browser client, one Express application server, and one MySQL database. Keep feature modules in the same server. The browser sends JSON requests and the server owns authentication, authorization and transactions. A scheduled automatic-order job runs in the same server and calls the same purchasing rules.

## Consequences

A server connection is required to save work. This is small enough for the course project.

## Alternatives considered

Independent desktop databases would not share current inventory. Separate microservices add deployment and coordination work.

## Related artifacts

[Feature index](../../features/README.md) and [Quality attributes](../nfr/quality-attributes.md).
