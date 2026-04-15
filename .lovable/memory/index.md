# Project Memory

## Core
Bolão Copa do Mundo corporativo multi-tenant. PT-BR interface. Nome: Palpitador.
Green/gold/blue sport palette. Plus Jakarta Sans headings, Inter body.
No fake data — always empty states when DB is empty.
Lovable Cloud enabled for auth, DB, storage.

## Memories
- [Data model](mem://features/data-model) — Full schema: companies, participants, matches, predictions, scoring_rules, etc.
- [Performance](mem://features/performance) — DB indexes on all key columns, server-side pagination (50/page) on participants, backend prediction lock trigger
