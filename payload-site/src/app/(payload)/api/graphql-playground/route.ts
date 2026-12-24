/* THIS FILE WAS GENERATED AUTOMATICALLY BY PAYLOAD. */
/* DO NOT MODIFY IT BECAUSE IT COULD BE REWRITTEN AT ANY TIME. */
import config from '@payload-config'
import '@payloadcms/next/css'
import { GRAPHQL_PLAYGROUND_GET } from '@payloadcms/next/routes'

const playground = GRAPHQL_PLAYGROUND_GET(config)

// Pas de playground GraphQL en production.
export const GET: typeof playground = (...args) =>
  process.env.NODE_ENV === 'production'
    ? Promise.resolve(new Response('Not Found', { status: 404 }))
    : playground(...args)
