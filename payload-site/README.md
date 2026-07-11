# Charousse Payload Cloudflare Spike

This is the parallel Payload + Next.js implementation for Charousse. The current
Gatsby site remains at the repository root while this spike lives in
`payload-site/`.

The target stack is:

- Payload CMS admin at `/admin`
- Next.js public routes
- Cloudflare Workers hosting
- Cloudflare D1 database
- Cloudflare R2 media uploads
- Stripe Checkout and Brevo email in later phases

## Current Spike Scope

Implemented so far:

- Official Payload Cloudflare D1 template scaffold
- `media` uploads configured for R2
- `organizers` collection
- `stages` collection
- Public homepage reading published stages
- `/calendrier` stage listing
- `/stages/[slug]` stage detail route placeholder
- Seasonal issues at `/rubrique` with a permanent URL per edition
- Draft web/email previews and a one-way Brevo campaign-draft synchronization

## Local Development

```bash
cd payload-site
pnpm install
cp .env.example .env
pnpm dev
```

Set `PAYLOAD_SECRET` in `.env` before using the admin. Wrangler creates local
bindings for D1 and R2 during development.

## Seasonal issues and Brevo

Create each edition in **Contenu → Rubriques saisonnières**. Payload is the
source of editorial content; Brevo is only used to select recipients, test,
schedule, send, and report on a campaign.

Before creating a Brevo draft, configure these values locally and in every
Cloudflare environment:

- `PUBLIC_SITE_URL` — public HTTPS site origin, for example `https://charousse.fr`
- `BREVO_SENDER_ID` — numeric ID of a verified Brevo sender
- `BREVO_API_KEY` — add with `wrangler secret put BREVO_API_KEY`; never commit it
- `BREVO_API_BASE_URL` — normally `https://api.brevo.com/v3`; override only for tests

The admin can preview the saved draft on the site and as email HTML. It can only
create or update a Brevo campaign that is still in `draft` status—scheduled and
sent campaigns are never overwritten. If a create call times out, check Brevo
for the campaign before retrying because the remote draft may exist already.

For an `error` state, first verify the configured secrets and sender ID, then
look up the displayed campaign ID in Brevo. An expired synchronization lock
clears on the next sync attempt; do not manually change the read-only Brevo
fields. No recipient list or send action is exposed from Payload.

## Cloudflare Deployment Notes

Before production deployment:

- Create a D1 database and replace `DATABASE_ID` in `wrangler.jsonc`
- Create the R2 bucket named `charousse-payload-media`
- Set `PAYLOAD_SECRET` as a Cloudflare secret
- Run migrations before deploy

```bash
pnpm payload migrate:create
pnpm run deploy
```

## Upstream Template Notes

The rest of this README is preserved from the upstream Payload template for
Cloudflare-specific caveats.

# Payload Cloudflare Template

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/payloadcms/payload/tree/main/templates/with-cloudflare-d1)

**This can only be deployed on Paid Workers right now due to size limits.** This template comes configured with the bare minimum to get started on anything you need.

## Quick start

This template can be deployed directly to Cloudflare Workers by clicking the button to take you to the setup screen.

From there you can connect your code to a git provider such Github or Gitlab, name your Workers, D1 Database and R2 Bucket as well as attach any additional environment variables or services you need.

## Quick Start - local setup

To spin up this template locally, follow these steps:

### Clone

After you click the `Deploy` button above, you'll want to have standalone copy of this repo on your machine. Cloudflare will connect your app to a git provider such as Github and you can access your code from there.

### Local Development

## How it works

Out of the box, using [`Wrangler`](https://developers.cloudflare.com/workers/wrangler/) will automatically create local bindings for you to connect to the remote services and it can even create a local mock of the services you're using with Cloudflare.

We've pre-configured Payload for you with the following:

### Collections

See the [Collections](https://payloadcms.com/docs/configuration/collections) docs for details on how to extend this functionality.

- #### Users (Authentication)

  Users are auth-enabled collections that have access to the admin panel.

  For additional help, see the official [Auth Example](https://github.com/payloadcms/payload/tree/main/examples/auth) or the [Authentication](https://payloadcms.com/docs/authentication/overview#authentication-overview) docs.

- #### Media

  This is the uploads enabled collection.

### Image Storage (R2)

Images will be served from an R2 bucket which you can then further configure to use a CDN to serve for your frontend directly.

### D1 Database

The Worker will have direct access to a D1 SQLite database which Wrangler can connect locally to, just note that you won't have a connection string as you would typically with other providers.

You can enable read replicas by adding `readReplicas: 'first-primary'` in the DB adapter and then enabling it on your D1 Cloudflare dashboard. Read more about this feature on [our docs](https://payloadcms.com/docs/database/sqlite#d1-read-replicas).

## Working with Cloudflare

Firstly, after installing dependencies locally you need to authenticate with Wrangler by running:

```bash
pnpm wrangler login
```

This will take you to Cloudflare to login and then you can use the Wrangler CLI locally for anything, use `pnpm wrangler help` to see all available options.

Wrangler is pretty smart so it will automatically bind your services for local development just by running `pnpm dev`.

## Deployments

When you're ready to deploy, first make sure you have created your migrations:

```bash
pnpm payload migrate:create
```

Then run the following command:

```bash
pnpm run deploy
```

This will spin up Wrangler in `production` mode, run any created migrations, build the app and then deploy the bundle up to Cloudflare.

That's it! You can if you wish move these steps into your CI pipeline as well.

## Enabling logs

By default logs are not enabled for your API, we've made this decision because it does run against your quota so we've left it opt-in. But you can easily enable logs in one click in the Cloudflare panel, [see docs](https://developers.cloudflare.com/workers/observability/logs/workers-logs/#enable-workers-logs).

### Logger Configuration

This template includes a custom console-based logger compatible with Cloudflare Workers. Payload's default logger uses `pino-pretty`, which relies on Node.js APIs not available in Workers and would cause `fs.write is not implemented` errors.

The custom logger in `payload.config.ts`:

- Routes logs through `console.*` methods which Workers handles correctly
- Outputs JSON-formatted logs for Cloudflare observability
- Only active in production (development uses the default `pino-pretty` for better DX)

You can control the log level via the `PAYLOAD_LOG_LEVEL` environment variable (e.g., `debug`, `info`, `warn`, `error`).

### Diagnostic Channel Errors

If you see "Failed to publish diagnostic channel message" errors in your observability logs, these typically come from the `undici` HTTP client library. The template includes `skipSafeFetch: true` in the Media collection to use native fetch instead of undici for file uploads, which helps reduce these errors.

Cloudflare Workers runs in an [isolated environment that cannot access private IP ranges](https://developers.cloudflare.com/workers-vpc/examples/route-across-private-services/) by default, providing built-in SSRF protection. This makes `skipSafeFetch` safe to use.

## Known issues

### GraphQL

We are currently waiting on some issues with GraphQL to be [fixed upstream in Workers](https://github.com/cloudflare/workerd/issues/5175) so full support for GraphQL is not currently guaranteed when deployed.

### Worker size limits

We currently recommend deploying this template to the Paid Workers plan due to bundle [size limits](https://developers.cloudflare.com/workers/platform/limits/#worker-size) of 3mb. We're actively trying to reduce our bundle footprint over time to better meet this metric.

This also applies to your own code, in the case of importing a lot of libraries you may find yourself limited by the bundle.

## Questions

If you have any issues or questions, reach out to us on [Discord](https://discord.com/invite/payload) or start a [GitHub discussion](https://github.com/payloadcms/payload/discussions).
