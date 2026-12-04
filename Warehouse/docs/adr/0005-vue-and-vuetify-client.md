# ADR-0005: Vue and Vuetify client

**Status:** Accepted  
**Date:** 2026-12-04  
**Deciders:** Warehouse course project

## Context

The starter already contains Vue, Router and Vuetify.

## Decision

Reuse Vue for screen state, Vue Router for navigation and Vuetify native form/table patterns. Vite builds the client and Axios calls the API. Barcode scanners enter text into a focused labeled field and send Enter, with manual entry as fallback.

## Consequences

Office screens use a list then edit flow; floor screens show one direction and scan action. No scanner SDK is required.

## Alternatives considered

A custom widget library or native mobile application would duplicate existing course tools.

## Related artifacts

[Feature index](../../features/README.md) and [Quality attributes](../nfr/quality-attributes.md).
