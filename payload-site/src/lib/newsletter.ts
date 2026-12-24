import { requestBrevoNewsletterOptin } from '@/lib/brevo/client'

export type NewsletterResult = { ok: true } | { error: string; ok: false }

// ponytail: champ piege seul contre les robots, ajouter Turnstile si le formulaire sert a
// envoyer des confirmations a des adresses tierces.
export async function subscribeToNewsletter(
  form: FormData,
  optin: (email: string) => Promise<void> = requestBrevoNewsletterOptin,
): Promise<NewsletterResult> {
  const email = String(form.get('email') ?? '')
    .trim()
    .toLowerCase()
    .slice(0, 160)
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { error: 'Indiquez une adresse email valide.', ok: false }
  }
  // Champ piege invisible : un robot qui le remplit recoit une reponse normale, sans rien envoyer.
  if (String(form.get('website') ?? '').trim()) return { ok: true }

  await optin(email)
  return { ok: true }
}
