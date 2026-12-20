# TitleFlow
# NOTE: This was created with the help of AI to demonstrate technical and architectural capability to Pippin Title.
#   Future enhancements for discussion can be found in Github Issues.

A small Angular 22.3.4 title search order dashboard using fictional property data.

## Getting started

Prerequisites: Node.js 24.15 or newer in the 24.x series (recommended; compatible alternatives are Node.js 22.22.3+ in the 22.x series or 26+), npm, and an optional local Chrome/Chromium installation for Karma.

To RUN:

```bash
npm ci
npm start
```

Open http://localhost:4200/orders. No real API, credentials, or database are needed.

To TEST the following Test Suite:
order.service.spec.ts
order-store.service.spec.ts
order-form.component.spec.ts
app.spec.ts

```bash
ng test
```

## Features

- Order overview with global metrics, debounced search across orders, loading/error/empty states.
- Typed Reactive Forms, including ZIP code and conditional commercial parcel validation.
- Status workflow: pending → in progress → completed; invalid transitions rejected by the mock service.
- Two brand themes using shared tokens, reusable status badges, accessible native controls and responsive layout.
- Jasmine unit tests and Playwright end-to-end tests.

## Architecture

```text
Dashboard (container)
  ├── Form (validates + emits typed creation request)
  ├── List (renders records + emits typed status change)
  │    └── StatusBadge (reusable presentational component)
  └── OrderStoreService (RxJS + computed Signals)
       └── OrderService (mock asynchronous API)
            └── TitleOrder, API request/response types
```

- **RxJS:** debounceTime and distinctUntilChanged limit redundant searches; switchMap cancels stale mock requests; catchError keeps the query stream alive.
- **Signals:** toSignal bridges query state into the UI; computed derives metrics.
- **Data access:** the mock service exposes asynchronous Observable contracts; it can be replaced with HttpClient without changing its consumers. Global counts are intentionally independent of filters.
- **UI:** standalone and lazy-loaded dashboard, OnPush presentation, tracked table rows, CSS custom properties for branding.
- **Validation:** TypeScript and typed forms constrain client-side values, while cross-field validators model a business rule. Backend validation would still be required.

## Scope and production next steps

Data resets on reload and is entirely fictional. No live title search, authentication, or persistent storage is implemented. The three state choices are illustrative; no actual property/ZIP lookup is performed. A production implementation would add OAuth/OIDC, server-side RBAC and tenant isolation, runtime response validation, server-enforced business validation, pagination, real persistence, live updates, monitoring, and CI quality gates.
