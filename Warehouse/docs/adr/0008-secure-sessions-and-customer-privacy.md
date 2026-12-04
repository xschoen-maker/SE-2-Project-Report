# ADR-0008: Secure sessions and customer privacy

**Status:** Accepted  
**Date:** 2026-12-04  
**Deciders:** Warehouse course project

## Context

Staff roles and customer records must be separated on every request.

## Decision

Use HTTPS outside local development, salted password hashes, hashed random session tokens and a 30-minute idle timeout. Read role, active state and record scope on every request. Allow-list request and response fields. No database credentials or hashes go to the client. Keep SQL credentials in environment variables.

## Consequences

Tests must use two customers and forbidden staff operations. The browser menu is only a convenience; the API enforces access.

## Alternatives considered

Hiding menu items alone allows direct unauthorized requests.

## Related artifacts

[Feature index](../../features/README.md) and [Quality attributes](../nfr/quality-attributes.md).
