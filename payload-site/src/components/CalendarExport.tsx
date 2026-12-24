'use client'

import React, { useEffect, useId, useRef, useState } from 'react'

import { googleCalendarSubscribeUrl, webcalUrl } from '@/lib/ics'

function CalendarIcon() {
  return (
    <svg
      aria-hidden="true"
      className="cal-export__icon"
      fill="none"
      height="15"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.6"
      viewBox="0 0 16 16"
      width="15"
    >
      <rect height="11.5" rx="1.5" width="13" x="1.5" y="3" />
      <path d="M5 1.5V4M11 1.5V4M1.5 6.5h13" />
    </svg>
  )
}

function ChevronIcon({ open }: { open: boolean }) {
  return (
    <svg
      aria-hidden="true"
      className={open ? 'cal-export__chevron est-ouvert' : 'cal-export__chevron'}
      fill="none"
      height="12"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.6"
      viewBox="0 0 12 12"
      width="12"
    >
      <path d="M2.5 4.5 6 8l3.5-3.5" />
    </svg>
  )
}

export function CalendarSubscribe({ feedUrl }: { feedUrl: string }) {
  const [open, setOpen] = useState(false)
  const [copied, setCopied] = useState(false)
  const panelId = useId()
  const rootRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    if (!open) return

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false)
        triggerRef.current?.focus()
      }
    }

    const onPointerDown = (event: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setOpen(false)
      }
    }

    document.addEventListener('keydown', onKeyDown)
    document.addEventListener('mousedown', onPointerDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.removeEventListener('mousedown', onPointerDown)
    }
  }, [open])

  useEffect(() => {
    return () => {
      if (copyTimer.current) clearTimeout(copyTimer.current)
    }
  }, [])

  const copyFeedUrl = async () => {
    let ok = false
    if (navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(feedUrl)
        ok = true
      } catch {
        ok = false
      }
    }

    if (!ok) {
      try {
        const input = document.createElement('textarea')
        input.value = feedUrl
        input.setAttribute('readonly', '')
        input.style.position = 'fixed'
        input.style.opacity = '0'
        document.body.appendChild(input)
        input.select()
        ok = document.execCommand('copy')
        document.body.removeChild(input)
      } catch {
        ok = false
      }
    }

    if (ok) {
      setCopied(true)
      if (copyTimer.current) clearTimeout(copyTimer.current)
      copyTimer.current = setTimeout(() => setCopied(false), 2500)
    }
  }

  const webcal = webcalUrl(feedUrl)
  const googleUrl = googleCalendarSubscribeUrl(feedUrl)

  return (
    <div className="cal-export" ref={rootRef}>
      <button
        aria-controls={panelId}
        aria-expanded={open}
        className="cal-export__trigger"
        onClick={() => setOpen((value) => !value)}
        ref={triggerRef}
        type="button"
      >
        <CalendarIcon />
        <span>S’abonner au calendrier</span>
        <ChevronIcon open={open} />
      </button>

      {open ? (
        <div className="cal-export__panel" id={panelId}>
          <p className="cal-export__intro">
            Les nouveaux stages se mettent à jour automatiquement dans votre agenda.
          </p>
          <ul className="cal-export__liste">
            <li>
              <a className="cal-export__item" href={webcal} onClick={() => setOpen(false)}>
                <span className="cal-export__item-titre">Apple Calendrier / Outlook</span>
                <span className="cal-export__item-note">S’abonner dans votre application</span>
              </a>
            </li>
            <li>
              <a
                className="cal-export__item"
                href={googleUrl}
                onClick={() => setOpen(false)}
                rel="noopener noreferrer"
                target="_blank"
              >
                <span className="cal-export__item-titre">Google Agenda</span>
                <span className="cal-export__item-note">Ajouter par abonnement</span>
              </a>
            </li>
            <li>
              <button className="cal-export__item" onClick={copyFeedUrl} type="button">
                <span className="cal-export__item-titre">
                  {copied ? 'Lien copié' : 'Copier le lien du flux'}
                </span>
                <span className="cal-export__item-note">Outlook web, Thunderbird, autre…</span>
              </button>
            </li>
            <li>
              <a
                className="cal-export__item"
                download="charousse-calendrier.ics"
                href="/calendrier.ics?download=1"
                onClick={() => setOpen(false)}
              >
                <span className="cal-export__item-titre">Télécharger (.ics)</span>
                <span className="cal-export__item-note">Import ponctuel sans synchronisation</span>
              </a>
            </li>
          </ul>
          <span aria-live="polite" className="sr-only">
            {copied ? 'Lien du calendrier copié dans le presse-papiers.' : ''}
          </span>
        </div>
      ) : null}
    </div>
  )
}

export function StageCalendarMenu({
  googleUrl,
  icsHref,
}: {
  googleUrl: string | null
  icsHref: string
}) {
  const [open, setOpen] = useState(false)
  const panelId = useId()

  return (
    <div className="infos__agenda">
      <button
        aria-controls={panelId}
        aria-expanded={open}
        className="infos__agenda-btn"
        onClick={() => setOpen((value) => !value)}
        type="button"
      >
        <CalendarIcon />
        <span>Ajouter à mon calendrier</span>
        <ChevronIcon open={open} />
      </button>

      {open ? (
        <ul className="infos__agenda-liste" id={panelId}>
          <li>
            <a className="infos__agenda-lien" download href={icsHref}>
              <span>Apple Calendrier / Outlook</span>
              <span className="infos__agenda-format">.ics</span>
            </a>
          </li>
          {googleUrl ? (
            <li>
              <a
                className="infos__agenda-lien"
                href={googleUrl}
                rel="noopener noreferrer"
                target="_blank"
              >
                <span>Google Agenda</span>
                <span aria-hidden="true" className="infos__agenda-format">
                  ↗
                </span>
              </a>
            </li>
          ) : null}
        </ul>
      ) : null}
    </div>
  )
}
