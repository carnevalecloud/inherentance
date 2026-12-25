# Architecture

One AGPL-3.0 application for self-hosted and managed deployments. Cloudflare Workers hosts the API and frontend assets; D1 stores relational records; private R2 stores original media; Workers AI handles opt-in interviews and transcription; Vectorize provides permission-filtered retrieval. Use Astro, Hono, TypeScript and Basecoat UI.

## Security boundaries
Every request must authenticate a user and enforce ownership or explicit grants server-side. Family membership alone does not grant entry access. Never trust tenant IDs supplied by clients. AI retrieval must recheck access against D1 before exposing source content. Do not log testimony, transcripts or prompts. Server-side AI processing is not zero-knowledge encryption. No public media buckets. No AI impersonation.

## Release gates
Authentication, cross-tenant negative tests, deletion and revocation tests, export/import, backup restoration, dependency review and deployment smoke tests must pass before real family data is accepted.
