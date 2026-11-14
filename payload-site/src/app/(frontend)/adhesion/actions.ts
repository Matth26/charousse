'use server'

import configPromise from '@payload-config'
import { getPayload } from 'payload'

import { createMembershipRequest, type MembershipRequestResult } from '@/lib/membership-request'

export async function submitMembership(
  _previous: MembershipRequestResult | null,
  form: FormData,
): Promise<MembershipRequestResult> {
  const payload = await getPayload({ config: configPromise })
  try {
    return await createMembershipRequest(payload, form)
  } catch (error) {
    // Ne jamais journaliser les coordonnees saisies.
    payload.logger.error({ msg: 'membership request failed', name: (error as Error)?.name })
    return {
      errors: { form: 'L’enregistrement n’a pas abouti. Réessayez ou écrivez-nous.' },
      ok: false,
      values: Object.fromEntries([...form].filter(([, v]) => typeof v === 'string')) as Record<
        string,
        string
      >,
    }
  }
}
