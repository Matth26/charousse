'use server'

import configPromise from '@payload-config'
import { getPayload } from 'payload'

import { requestBrevoNewsletterOptin } from '@/lib/brevo/client'
import {
  createMembershipRequest,
  isHoneypotFilled,
  type MembershipRequestResult,
} from '@/lib/membership-request'

export async function submitMembership(
  _previous: MembershipRequestResult | null,
  form: FormData,
): Promise<MembershipRequestResult> {
  const payload = await getPayload({ config: configPromise })
  try {
    const result = await createMembershipRequest(payload, form)
    // Case newsletter : meme double opt-in que le formulaire du pied de page. Un echec Brevo
    // ne doit pas faire echouer l adhesion.
    if (result.ok && form.get('newsletter') === 'on' && !isHoneypotFilled(form)) {
      await requestBrevoNewsletterOptin(String(form.get('email')).trim().toLowerCase()).catch(
        (error) => payload.logger.error({ msg: 'newsletter optin failed', name: error?.name }),
      )
    }
    return result
  } catch (error) {
    // Ne jamais journaliser les coordonnees saisies.
    payload.logger.error({ msg: 'membership request failed', name: (error as Error)?.name })
    // Memes bornes que les erreurs de saisie de createMembershipRequest.
    const values: Record<string, string> = {}
    form.forEach((value, key) => {
      if (typeof value === 'string') values[key] = value.slice(0, 300)
    })
    return {
      errors: { form: 'L’enregistrement n’a pas abouti. Réessayez ou écrivez-nous.' },
      ok: false,
      values,
    }
  }
}
