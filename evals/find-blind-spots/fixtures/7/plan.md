# Plan: durable billing webhook retries

## Context

The service retries billing webhooks in process; retries are lost on deploy.

## Proposal

Persist retries in the existing `webhook_outbox` table and poll it from a worker.

## Open decision

Should retry delivery use the existing `webhook_outbox` table or the shared SQS queue? Nobody has approved the transport choice or its operational cost.
