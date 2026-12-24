import type { PayloadRequest } from 'payload'

import { sendBrevoEmail } from '@/lib/brevo/client'
import { ASSOCIATION, EMAIL } from '@/lib/site'
import type { Member, Membership, SiteSetting } from '@/payload-types'

const ASSOCIATION_NAME = "Charousse Terre d'Avenir"

const PAYMENT_METHOD_LABELS: Record<NonNullable<Membership['paymentMethod']>, string> = {
  card: 'Carte bancaire',
  cash: 'Espèces',
  cheque: 'Chèque',
  other: 'Autre',
  transfer: 'Virement',
}

export type MembershipReceiptContent = {
  subject: string
  text: string
}

export type MembershipReceiptInput = {
  amount?: number | null
  joinedAt?: string | null
  memberName: string
  paidAt?: string | null
  paymentMethod?: Membership['paymentMethod']
  season: string
}

function formatAmount(amount: number): string {
  const hasCents = !Number.isInteger(amount)
  const formatted = new Intl.NumberFormat('fr-FR', {
    maximumFractionDigits: hasCents ? 2 : 0,
    minimumFractionDigits: hasCents ? 2 : 0,
  }).format(amount)
  return `${formatted} €`
}

function formatDate(isoDate?: string | null): string | null {
  if (!isoDate) return null
  const parsed = new Date(isoDate)
  if (Number.isNaN(parsed.getTime())) return null
  return new Intl.DateTimeFormat('fr-FR', {
    day: '2-digit',
    month: '2-digit',
    timeZone: 'Europe/Paris',
    year: 'numeric',
  }).format(parsed)
}

export function formatMembershipReceiptEmail(
  input: MembershipReceiptInput,
): MembershipReceiptContent {
  const memberName = input.memberName.trim() || 'Adhérent'
  const subject = `Récépissé d'adhésion — ${ASSOCIATION_NAME} (${input.season})`
  const paidDate = formatDate(input.paidAt) ?? formatDate(input.joinedAt)
  const paymentMethodLabel = input.paymentMethod ? PAYMENT_METHOD_LABELS[input.paymentMethod] : null

  const details = [`Adhérent : ${memberName}`, `Année d'adhésion : ${input.season}`]
  if (typeof input.amount === 'number' && Number.isFinite(input.amount)) {
    details.push(`Montant de la cotisation : ${formatAmount(input.amount)}`)
  }
  if (paidDate) {
    details.push(`Date de règlement : ${paidDate}`)
  }
  if (paymentMethodLabel) {
    details.push(`Moyen de paiement : ${paymentMethodLabel}`)
  }

  const text = [
    `Bonjour ${memberName},`,
    '',
    `Nous vous confirmons la prise en compte de votre adhésion à l'association ${ASSOCIATION_NAME} pour l'année ${input.season}.`,
    `Ce courriel vaut récépissé d'adhésion.`,
    '',
    ...details,
    '',
    'Merci pour votre soutien.',
    'Pour toute question, vous pouvez répondre directement à ce courriel.',
    '',
    ASSOCIATION_NAME,
    ASSOCIATION.address,
  ].join('\n')

  return { subject, text }
}

function resolveMemberName(member: Pick<Member, 'displayName' | 'firstName' | 'lastName'>): string {
  const fullName = [member.firstName, member.lastName].filter(Boolean).join(' ').trim()
  return fullName || member.displayName?.trim() || 'Adhérent'
}

async function resolveReplyToEmail(req: PayloadRequest): Promise<string> {
  try {
    const settings = (await req.payload.findGlobal({
      slug: 'site-settings' as never,
      depth: 0,
      overrideAccess: true,
      req,
    })) as SiteSetting | null
    const configured = settings?.contactEmail?.trim()
    return configured || EMAIL
  } catch {
    return EMAIL
  }
}

async function resolveMember(
  membership: Membership,
  req: PayloadRequest,
): Promise<Pick<Member, 'displayName' | 'email' | 'firstName' | 'lastName'> | null> {
  if (typeof membership.member === 'object' && membership.member !== null) {
    return membership.member
  }
  if (typeof membership.member !== 'number') return null
  return req.payload.findByID({
    collection: 'members',
    depth: 0,
    id: membership.member,
    overrideAccess: true,
    req,
  })
}

export function shouldSendMembershipReceipt(
  doc: Membership,
  previousDoc?: Partial<Membership> | null,
  context?: Record<string, unknown>,
): boolean {
  if (context?.skipMembershipReceipt === true) return false
  if (doc.status !== 'active' || doc.paymentStatus !== 'paid') return false
  if (doc.receiptSentAt || previousDoc?.receiptSentAt) return false
  return true
}

export async function maybeSendMembershipReceipt(args: {
  context?: Record<string, unknown>
  doc: Membership
  previousDoc?: Partial<Membership> | null
  req: PayloadRequest
}): Promise<Membership> {
  const { context, doc, previousDoc, req } = args
  if (!shouldSendMembershipReceipt(doc, previousDoc, context)) {
    return doc
  }

  let member: Pick<Member, 'displayName' | 'email' | 'firstName' | 'lastName'> | null = null
  try {
    member = await resolveMember(doc, req)
  } catch (error) {
    req.payload.logger.error({
      membershipID: doc.id,
      msg: 'membership receipt skipped: failed to load member',
      name: (error as Error)?.name,
    })
    return doc
  }

  const recipientEmail = member?.email?.trim().toLowerCase()
  if (!member || !recipientEmail) {
    req.payload.logger.warn({
      membershipID: doc.id,
      msg: 'membership receipt skipped: member has no email',
    })
    return doc
  }

  const memberName = resolveMemberName(member)
  const replyToEmail = await resolveReplyToEmail(req)
  const { subject, text } = formatMembershipReceiptEmail({
    amount: doc.amount,
    joinedAt: doc.joinedAt,
    memberName,
    paidAt: doc.paidAt,
    paymentMethod: doc.paymentMethod,
    season: doc.season,
  })

  try {
    await sendBrevoEmail(
      {
        replyTo: { email: replyToEmail, name: ASSOCIATION_NAME },
        subject,
        text,
        to: { email: recipientEmail, name: memberName },
      },
      { operation: 'membership_receipt' },
    )
  } catch (error) {
    req.payload.logger.error({
      membershipID: doc.id,
      msg: 'membership receipt email failed',
      name: (error as Error)?.name,
    })
    return doc
  }

  const sentAt = new Date().toISOString()
  try {
    await req.payload.update({
      collection: 'memberships',
      // Empeche une recursion sur afterChange tout en partageant la transaction SQLite/D1.
      context: { skipMembershipReceipt: true },
      data: { receiptSentAt: sentAt },
      id: doc.id,
      overrideAccess: true,
      req,
    })
    return { ...doc, receiptSentAt: sentAt }
  } catch (error) {
    req.payload.logger.error({
      membershipID: doc.id,
      msg: 'membership receipt sent but failed to persist receiptSentAt',
      name: (error as Error)?.name,
    })
    return doc
  }
}
