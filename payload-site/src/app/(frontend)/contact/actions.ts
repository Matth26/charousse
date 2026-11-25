'use server'

import { sendBrevoEmail } from '@/lib/brevo/client'
import { sendContactMessage, type ContactResult } from '@/lib/contact'
import { getSiteSettings } from '@/lib/settings'

export async function submitContact(
  _previous: ContactResult | null,
  form: FormData,
): Promise<ContactResult> {
  // Champ piege (companyFax, ou website dans les pages en cache) : reponse normale, rien n est envoye.
  if (['companyFax', 'website'].some((key) => String(form.get(key) ?? '').trim())) return { ok: true }
  try {
    const { email } = await getSiteSettings()
    return await sendContactMessage(form, email, sendBrevoEmail)
  } catch (error) {
    // Ne jamais journaliser le message ni les coordonnees saisies.
    console.error(JSON.stringify({ event: 'contact_email_failed', message: (error as Error)?.message }))
    const values: Record<string, string> = {}
    form.forEach((value, key) => {
      if (typeof value === 'string') values[key] = value.slice(0, 5000)
    })
    return {
      errors: { form: 'L’envoi n’a pas abouti. Réessayez, ou écrivez-nous directement à l’adresse ci-dessus.' },
      ok: false,
      values,
    }
  }
}
