import type { sendBrevoEmail } from '@/lib/brevo/client'

export type ContactResult =
  | { ok: true }
  // values : la saisie est renvoyee pour que le formulaire ne se vide pas en cas d erreur.
  | { errors: Partial<Record<string, string>>; ok: false; values: Record<string, string> }

type Send = typeof sendBrevoEmail

const text = (form: FormData, key: string, max = 200) =>
  String(form.get(key) ?? '')
    .trim()
    .replace(/\s+/g, ' ')
    .slice(0, max)

// ponytail: champ piege seul contre les robots ; le courriel ne part que vers l adresse du
// site, jamais vers une adresse saisie. Ajouter Turnstile si du spam passe.
export async function sendContactMessage(
  form: FormData,
  to: string,
  send: Send,
): Promise<ContactResult> {
  const name = text(form, 'name', 120)
  const email = text(form, 'email', 160).toLowerCase()
  const message = String(form.get('message') ?? '')
    .trim()
    .slice(0, 5000)

  const errors: Partial<Record<string, string>> = {}
  if (!name) errors.name = 'Indiquez votre nom.'
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = 'Indiquez une adresse email valide.'
  if (!message) errors.message = 'Écrivez votre message.'
  if (Object.keys(errors).length > 0) {
    const values: Record<string, string> = {}
    form.forEach((value, key) => {
      if (typeof value === 'string') values[key] = value.slice(0, 5000)
    })
    return { errors, ok: false, values }
  }

  // Champ piege invisible : un robot qui le remplit recoit une reponse normale, sans rien envoyer.
  if (text(form, 'website')) return { ok: true }

  await send({
    replyTo: { email, name },
    subject: `Message de ${name}`,
    text: [
      'Message envoyé depuis le formulaire de contact du site.',
      '',
      `Nom : ${name}`,
      `Email : ${email}`,
      '',
      message,
      '',
      'Pour répondre, répondez simplement à ce courriel.',
    ].join('\n'),
    to,
  })
  return { ok: true }
}
