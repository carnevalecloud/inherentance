# Preview deployment

The current release is a public, non-data-collecting preview. Do not use it to store private information.

Use Cloudflare Workers with static assets. Build with npm install && npm run build. Configure the Worker entrypoint as worker/index.ts, static asset directory as dist, asset binding ASSETS, and run the Worker first for /api/* (or all routes). Set a current compatibility date. Deploy using the Cloudflare CLI for a new project, following https://developers.cloudflare.com/cf/agents/index.md. Verify / and /api/health. No database or AI binding is required for this preview.

Production requires D1, R2, AI, authentication, tenant authorization tests and verified recovery. Never enable private data collection before these gates pass.
