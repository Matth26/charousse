import type { Payload } from 'payload'

export const SUGGESTED_AMOUNT = 10
export const MIN_CARD_AMOUNT = 5

export const PAYMENT_METHODS = ['card', 'cheque', 'cash', 'transfer'] as const
export type PaymentMethod = (typeof PAYMENT_METHODS)[number]

export type MembershipRequestErrors = Partial<Record<string, string>>
export type MembershipRequestResult =
  | { ok: true; paymentMethod: PaymentMethod }
  // values : la saisie est renvoyee pour que le formulaire ne se vide pas en cas d erreur.
  | { errors: MembershipRequestErrors; ok: false; values: Record<string, string> }

// companyFax : nom actuel du champ piege ; website : ancien nom, encore envoye par des pages en cache.
export const isHoneypotFilled = (form: FormData) =>
  ['companyFax', 'website'].some((key) => String(form.get(key) ?? '').trim() !== '')

const text = (form: FormData, key: string, max = 200) =>
  String(form.get(key) ?? '')
    .trim()
    .replace(/\s+/g, ' ')
    .slice(0, max)

// Annee civile de l adhesion, a l heure de Paris.
export function currentSeason(now = new Date()): string {
  return new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', year: 'numeric' }).format(now)
}

// Memes informations que la fiche papier, sans la date de naissance ni le telephone.
export async function createMembershipRequest(
  payload: Payload,
  form: FormData,
): Promise<MembershipRequestResult> {
  const firstName = text(form, 'firstName', 80)
  const lastName = text(form, 'lastName', 80)
  const email = text(form, 'email', 160).toLowerCase()
  const address = String(form.get('address') ?? '')
    .trim()
    .slice(0, 300)
  const postalCode = text(form, 'postalCode', 12)
  const city = text(form, 'city', 80)
  const amount = Number(text(form, 'amount', 10).replace(',', '.'))
  const paymentMethod = text(form, 'paymentMethod', 10) as PaymentMethod

  const errors: MembershipRequestErrors = {}
  if (!firstName) errors.firstName = 'Indiquez votre prénom.'
  if (!lastName) errors.lastName = 'Indiquez votre nom.'
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = 'Indiquez une adresse email valide.'
  if (!address) errors.address = 'Indiquez votre adresse.'
  if (!postalCode) errors.postalCode = 'Indiquez votre code postal.'
  if (!city) errors.city = 'Indiquez votre ville.'
  if (!PAYMENT_METHODS.includes(paymentMethod)) {
    errors.paymentMethod = 'Choisissez un mode de règlement.'
  }
  if (!Number.isFinite(amount) || amount <= 0 || amount > 10000) {
    errors.amount = 'Indiquez le montant de votre cotisation.'
  } else if (paymentMethod === 'card' && amount < MIN_CARD_AMOUNT) {
    errors.amount = `Le montant minimum par carte est de ${MIN_CARD_AMOUNT} €.`
  }
  if (form.get('statutes') !== 'on')
    errors.statutes = 'Cette déclaration est nécessaire pour adhérer.'
  if (form.get('privacy') !== 'on') {
    errors.privacy = 'Votre accord est nécessaire pour enregistrer votre adhésion.'
  }
  if (Object.keys(errors).length > 0) {
    const values: Record<string, string> = {}
    form.forEach((value, key) => {
      if (typeof value === 'string') values[key] = value.slice(0, 300)
    })
    return { errors, ok: false, values }
  }

  // Champ piege invisible : un robot qui le remplit recoit une reponse normale, sans rien creer.
  if (isHoneypotFilled(form)) return { ok: true, paymentMethod }

  const season = currentSeason()

  // Renouvellement : on rattache a la fiche existante sans la modifier, pour qu un tiers
  // connaissant un nom et un email ne puisse pas ecraser des coordonnees.
  const sameEmail = await payload.find({
    collection: 'members',
    depth: 0,
    limit: 50,
    where: { email: { equals: email } },
  })
  const same = (a: string, b: string) => a.localeCompare(b, 'fr', { sensitivity: 'base' }) === 0
  const existing = sameEmail.docs.find(
    (doc) => same(doc.firstName, firstName) && same(doc.lastName, lastName),
  )
  const member =
    existing ??
    (await payload.create({
      collection: 'members',
      data: {
        address,
        city,
        email,
        firstName,
        lastName,
        newsletterConsent: form.get('newsletter') === 'on',
        postalCode,
        privacyNoticeDeliveredAt: new Date().toISOString(),
      },
    }))

  const findSeasonMembership = () =>
    payload.find({
      collection: 'memberships',
      depth: 0,
      limit: 1,
      where: { and: [{ member: { equals: member.id } }, { season: { equals: season } }] },
    })
  if ((await findSeasonMembership()).totalDocs > 0) return { ok: true, paymentMethod }
  try {
    await payload.create({
      collection: 'memberships',
      data: {
        amount: Math.round(amount * 100) / 100,
        joinedAt: new Date().toISOString(),
        member: member.id,
        paymentMethod,
        paymentStatus: 'pending',
        season,
        source: 'website',
        status: 'active',
      },
    })
  } catch (error) {
    // Double envoi simultane : l autre requete a cree l adhesion entre-temps (index unique
    // membre + saison, ou hook Memberships). Meme reponse qu un renouvellement deja enregistre.
    if ((await findSeasonMembership()).totalDocs > 0) return { ok: true, paymentMethod }
    throw error
  }

  return { ok: true, paymentMethod }
}
