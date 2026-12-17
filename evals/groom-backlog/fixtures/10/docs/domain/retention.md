---
domain: retention
consumer: groom-backlog
status: confirmed
authority: human
confirmed_by: product lead
source: retention session turn 2
---
# Domain: Retention

## Terms
- [confirmed] **Retention period** — how long exported reports are kept before automatic deletion.

## Invariants
- [confirmed] **Inv-1** — exported reports older than the retention period are deleted.

## Examples
- [confirmed] **Ex-1** — a report exported 30 days ago survives a one-year policy.

## Bounded contexts
- [confirmed] **Retention** — report lifecycle inside the local store.
