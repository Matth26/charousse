import configPromise from '@payload-config'
import { getPayload } from 'payload'

import type { User } from '@/payload-types'

export async function getAuthenticatedPayloadUser(headers: Headers): Promise<User | null> {
  const payload = await getPayload({ config: configPromise })
  const { user } = await payload.auth({
    canSetHeaders: false,
    headers,
  })

  return user?.collection === 'users' ? (user as User) : null
}
