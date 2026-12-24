import fs from 'fs'
import path from 'path'
import { sqliteD1Adapter } from '@payloadcms/db-d1-sqlite'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import { buildConfig, type PayloadLogger } from 'payload'
import { fileURLToPath } from 'url'
import { CloudflareContext, getCloudflareContext } from '@opennextjs/cloudflare'
import { GetPlatformProxyOptions } from 'wrangler'
import { r2Storage } from '@payloadcms/storage-r2'
import { fr } from '@payloadcms/translations/languages/fr'

import { Users } from './collections/Users'
import { Media } from './collections/Media'
import { Members } from './collections/Members'
import { Memberships } from './collections/Memberships'
import { Organizers } from './collections/Organizers'
import { Pages } from './collections/Pages'
import { SeasonalIssues } from './collections/SeasonalIssues'
import { Stages } from './collections/Stages'
import { SiteSettings } from './globals/SiteSettings'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)
const realpath = (value: string) => (fs.existsSync(value) ? fs.realpathSync(value) : undefined)

const isCLI = process.argv.some((value) =>
  realpath(value)?.endsWith(path.join('payload', 'bin.js')),
)
const isProduction = process.env.NODE_ENV === 'production'
const isNextBuild =
  process.env.NEXT_PHASE === 'phase-production-build' || process.env.npm_lifecycle_event === 'build'

const createLog =
  (level: string, fn: typeof console.log) => (objOrMsg: object | string, msg?: string) => {
    if (typeof objOrMsg === 'string') {
      fn(JSON.stringify({ level, msg: objOrMsg }))
    } else {
      fn(JSON.stringify({ level, ...objOrMsg, msg: msg ?? (objOrMsg as { msg?: string }).msg }))
    }
  }

const cloudflareLogger = {
  level: process.env.PAYLOAD_LOG_LEVEL || 'info',
  trace: createLog('trace', console.debug),
  debug: createLog('debug', console.debug),
  info: createLog('info', console.log),
  warn: createLog('warn', console.warn),
  error: createLog('error', console.error),
  fatal: createLog('fatal', console.error),
  silent: () => {},
} as unknown as PayloadLogger

const cloudflare =
  isCLI || !isProduction || isNextBuild
    ? await getCloudflareContextFromWrangler()
    : await getCloudflareContext({ async: true })

// sharp genere les variantes d images (imageSizes). Indisponible sur Workers :
// on le charge uniquement en local (import/CLI ou dev), jamais dans le Worker de prod.
const sharp = (isCLI || !isProduction
  ? (await import(/* webpackIgnore: true */ `${'__sharp'.replaceAll('_', '')}`)).default
  : undefined) as unknown as Parameters<typeof buildConfig>[0]['sharp']

export default buildConfig({
  admin: {
    components: {
      beforeDashboard: ['/components/admin/Dashboard'],
      graphics: {
        Icon: '/components/admin/Icon',
        Logo: '/components/admin/Logo',
      },
    },
    dateFormat: "d MMMM yyyy 'à' HH:mm",
    meta: {
      titleSuffix: '- Charousse',
    },
    user: Users.slug,
    importMap: {
      baseDir: path.resolve(dirname),
    },
  },
  collections: [Users, Media, Organizers, Pages, SeasonalIssues, Stages, Members, Memberships],
  globals: [SiteSettings],
  // Inutilisé, et les horaires (« 06:00 ») ne sont pas des noms GraphQL valides.
  graphQL: { disable: true },
  i18n: {
    fallbackLanguage: 'fr',
    supportedLanguages: { fr },
  },
  editor: lexicalEditor(),
  sharp,
  secret: process.env.PAYLOAD_SECRET || '',
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
  db: sqliteD1Adapter({
    binding: cloudflare.env.D1,
    migrationDir: path.resolve(dirname, 'migrations'),
    push: false,
  }),
  logger: isProduction ? cloudflareLogger : undefined,
  upload: {
    abortOnLimit: true,
    limits: {
      fileSize: 20 * 1024 * 1024,
    },
    responseOnLimit: 'Cette image dépasse la limite de 20 Mo.',
  },
  // R2 en production ; disque local en dev/import (le proxy wrangler local ne
  // gere pas l upload binaire vers R2). L import de production (cutover) se fait
  // avec NODE_ENV=production pour cibler R2.
  plugins: isProduction
    ? [
        r2Storage({
          bucket: cloudflare.env.R2,
          collections: { media: true },
        }),
      ]
    : [],
})

// Adapted from https://github.com/opennextjs/opennextjs-cloudflare/blob/d00b3a13e42e65aad76fba41774815726422cc39/packages/cloudflare/src/api/cloudflare-context.ts#L328C36-L328C46
function getCloudflareContextFromWrangler(): Promise<CloudflareContext> {
  return import(/* webpackIgnore: true */ `${'__wrangler'.replaceAll('_', '')}`).then(
    ({ getPlatformProxy }) =>
      getPlatformProxy({
        environment: process.env.CLOUDFLARE_ENV,
        remoteBindings: isProduction && !isNextBuild,
      } satisfies GetPlatformProxyOptions),
  )
}
