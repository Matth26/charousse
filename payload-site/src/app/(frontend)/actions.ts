'use server'

import { subscribeToNewsletter, type NewsletterResult } from '@/lib/newsletter'

export async function subscribeNewsletter(
  _previous: NewsletterResult | null,
  form: FormData,
): Promise<NewsletterResult> {
  // Champ piege (companyFax, ou website dans les pages en cache) : reponse normale, rien n est envoye.
  if (['companyFax', 'website'].some((key) => String(form.get(key) ?? '').trim())) return { ok: true }
  try {
    return await subscribeToNewsletter(form)
  } catch (error) {
    // Ne jamais journaliser l adresse saisie.
    console.error(JSON.stringify({ event: 'newsletter_optin_failed', message: (error as Error)?.message }))
    return { error: 'L’inscription n’a pas abouti. Réessayez ou écrivez-nous.', ok: false }
  }
}
