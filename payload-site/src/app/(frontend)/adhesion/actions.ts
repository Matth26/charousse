'use server'

import configPromise from '@payload-config'
import { getPayload } from 'payload'

import { requestBrevoNewsletterOptin } from '@/lib/brevo/client'
import { createMembershipRequest, type MembershipRequestResult } from '@/lib/membership-request'

export async function submitMembership(
  _previous: MembershipRequestResult | null,
  form: FormData,
): Promise<MembershipRequestResult> {
  const payload = await getPayload({ config: configPromise })
  try {
    const result = await createMembershipRequest(payload, form)
    // Case newsletter : meme double opt-in que le formulaire du pied de page. Un echec Brevo
    // ne doit pas faire echouer l adhesion.
    if (result.ok && form.get('newsletter') === 'on' && !form.get('website')) {
      await requestBrevoNewsletterOptin(String(form.get('email')).trim().toLowerCase()).catch(
        (error) => payload.logger.error({ msg: 'newsletter optin failed', name: error?.name }),
      )
    }
    return result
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
