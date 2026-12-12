# Isolated Atriveo website deployment

Tracking #47 and atishay-kasliwal/Atriveo#118. This manual entry point reuses existing repository-level Cloudflare secrets without returning their values, moving them to another repository, or changing the portfolio deployment workflow.

```mermaid
flowchart TD
    A[Owner reviews and merges workflow PR] --> B[Manual dispatch from portfolio master]
    B --> C[Owner reviews separate protected environment]
    C --> D[Verify exact Atriveo main-history SHA and successful main website CI]
    D --> E[Check out immutable source and validate website build]
    E --> F[Expose existing Cloudflare secrets to deploy step only]
    F --> G[Deploy separate atriveo-website Pages project]
    G --> H[Verify actual deployment URL, consent and domain status]
```

The `atriveo-website-production` environment requires owner review, disables admin bypass and accepts protected branches only. The workflow additionally accepts only manual dispatch from master. It checks out Atriveo main history and requires the latest push website CI for the exact selected source to succeed before checking out that immutable source. Secret values never become artifacts, outputs or printed diagnostics.

Run `node --test tests/atriveo-deploy-guard.test.mjs` to check the gate with synthetic metadata. A prepared workflow is not a successful deployment. A successful Pages deployment does not establish an active apex domain, real GA arrival or Search Console verification.

Neither the existing portfolio workflow nor its website source, domain, storage bindings or schedules is changed. No wildcard routes, DNS deletion or unrelated application deployments are part of this job. The selected source contains an opt-in-only analytics implementation. Its GA stream settings and actual production behavior still require live verification.

For rollback, manually select a previously reviewed Atriveo main-history SHA with successful website CI and approve the environment job. Do not change the portfolio project or use an arbitrary branch as a release source. Apex DNS changes remain a separate scoped operation under Atriveo #118.
