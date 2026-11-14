'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import React, { useEffect, useRef, useState } from 'react'

import { EMAIL, FOOTER_NAV, INSTAGRAM_URL, NAV } from '@/lib/site'

export type SiteChromeFooter = {
  copyright?: string | null
  email?: string
  social?: { label: string; url: string }[]
}

function isActive(pathname: string, href: string) {
  if (href === '/') return pathname === '/'
  if (href === '/calendrier' && pathname.startsWith('/stages/')) return true
  return pathname === href || pathname.startsWith(`${href}/`)
}

export function SiteChrome({
  children,
  footer,
}: {
  children: React.ReactNode
  footer?: SiteChromeFooter
}) {
  const email = footer?.email || EMAIL
  const social = footer?.social?.length
    ? footer.social
    : [{ label: 'Instagram', url: INSTAGRAM_URL }]
  const pathname = usePathname()
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const toggleRef = useRef<HTMLButtonElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  const drawerRef = useRef<HTMLElement>(null)
  const navRef = useRef<HTMLElement>(null)
  const mainRef = useRef<HTMLElement>(null)
  const footerRef = useRef<HTMLElement>(null)

  useEffect(() => {
    const background = [navRef.current, mainRef.current, footerRef.current]
    document.documentElement.style.overflow = open ? 'hidden' : ''
    background.forEach((element) => {
      if (element) element.inert = open
    })

    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }

    document.addEventListener('keydown', onKey)
    if (open) closeRef.current?.focus()

    return () => {
      document.removeEventListener('keydown', onKey)
      document.documentElement.style.overflow = ''
      background.forEach((element) => {
        if (element) element.inert = false
      })
    }
  }, [open])

  // Scroll reveal: fade sections up on entry. Re-scans on route change.
  useEffect(() => {
    const items = Array.from(document.querySelectorAll<HTMLElement>('.rv'))
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    if (reduce || !('IntersectionObserver' in window)) {
      items.forEach((element) => element.classList.add('in'))
      return
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('in')
            observer.unobserve(entry.target)
          }
        })
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.1 },
    )

    items.forEach((element) => observer.observe(element))
    return () => observer.disconnect()
  }, [pathname])

  // Bascule la barre du mode transparent (accueil : posee sur la frise) au mode
  // papier, des les premiers pixels de defilement.
  const isHome = pathname === '/'
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const close = () => {
    setOpen(false)
    toggleRef.current?.focus()
  }

  const trapFocus = (event: React.KeyboardEvent) => {
    if (event.key !== 'Tab' || !drawerRef.current) return

    const items = drawerRef.current.querySelectorAll<HTMLAnchorElement | HTMLButtonElement>(
      'a[href], button:not([disabled])',
    )
    if (items.length === 0) return

    const first = items[0]
    const last = items[items.length - 1]

    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault()
      last.focus()
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault()
      first.focus()
    }
  }

  const siteClass = ['site', isHome ? 'site--accueil' : '', open ? 'is-drawer-open' : '']
    .filter(Boolean)
    .join(' ')

  return (
    <div className={siteClass}>
      <a className="skip-link" href="#contenu">
        Aller au contenu
      </a>

      <nav
        aria-label="Navigation principale"
        className={scrolled ? 'nav is-scrolled' : 'nav'}
        ref={navRef}
      >
        <div className="nav__inner">
          <Link className="nav__brand" href="/" onClick={() => setOpen(false)}>
            Charousse
          </Link>
          <div className="nav__links">
            {NAV.map((item) => (
              <Link
                aria-current={isActive(pathname, item.href) ? 'page' : undefined}
                className={isActive(pathname, item.href) ? 'is-active' : undefined}
                href={item.href}
                key={item.href}
              >
                {item.label}
              </Link>
            ))}
          </div>
          <button
            aria-controls="site-drawer"
            aria-expanded={open}
            aria-label="Ouvrir le menu"
            className="nav__toggle"
            onClick={() => setOpen(true)}
            ref={toggleRef}
            type="button"
          >
            <span aria-hidden="true" />
            <span aria-hidden="true" />
            <span aria-hidden="true" />
          </button>
        </div>
      </nav>

      <div aria-hidden={!open} className="scrim" onClick={close} role="presentation" />
      <aside
        aria-hidden={!open}
        aria-label="Menu"
        className="drawer"
        id="site-drawer"
        onKeyDown={trapFocus}
        ref={drawerRef}
      >
        <div className="drawer__head">
          <Link className="drawer__brand" href="/" onClick={close}>
            Charousse
          </Link>
          <button
            aria-label="Fermer le menu"
            className="drawer__close"
            onClick={close}
            ref={closeRef}
            type="button"
          >
            ×
          </button>
        </div>
        <nav aria-label="Navigation">
          {NAV.map((item) => (
            <Link
              aria-current={isActive(pathname, item.href) ? 'page' : undefined}
              className={isActive(pathname, item.href) ? 'is-active' : undefined}
              href={item.href}
              key={item.href}
              onClick={close}
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </aside>

      <main id="contenu" ref={mainRef} tabIndex={-1}>
        {children}
      </main>

      <footer className="pied" ref={footerRef}>
        <div className="wrap">
          <div className="pied__principal">
            <div className="pied__lieu">
              <Link className="pied__nom" href="/">
                Charousse
              </Link>
              <p className="pied__adresse">
                Un lieu d’accueil et de partage
                <br />
                Vallée de la Sye · Vercors · Drôme
              </p>
              <a className="pied__mail" href={`mailto:${email}`}>
                {email}
              </a>
            </div>

            <nav aria-label="Liens utiles" className="pied__navigation">
              <h2 className="label">Gardons le lien</h2>
              <ul className="pied__liste">
                {FOOTER_NAV.filter((item) => ['/plan', '/liens'].includes(item.href)).map(
                  (item) => (
                    <li key={item.href}>
                      <Link href={item.href}>{item.label}</Link>
                    </li>
                  ),
                )}
                {social.map((item) => (
                  <li key={item.url}>
                    <a href={item.url} rel="noopener noreferrer" target="_blank">
                      {item.label} <span aria-hidden="true">↗</span>
                    </a>
                  </li>
                ))}
              </ul>
            </nav>

            <div className="pied__adhesion">
              <h2 className="label">Faire vivre le lieu</h2>
              <p>
                Votre adhésion soutient Charousse
                <br />
                et la vie de l’association. À prix libre.
              </p>
              <Link className="bouton bouton--ligne" href="/adhesion">
                Adhérer à l’association <span aria-hidden="true">→</span>
              </Link>
            </div>
          </div>

          <div className="pied__bas">
            <div className="pied__credits">
              <span>
                {footer?.copyright || `© ${new Date().getFullYear()} Charousse`} · Association
                Charousse Terre d’Avenir
              </span>
              <span>
                Dessins de{' '}
                <a href="https://celinemolina.com/" rel="noopener noreferrer" target="_blank">
                  Céline Molina
                </a>
              </span>
            </div>
            <nav aria-label="Informations légales" className="pied__liens">
              {FOOTER_NAV.filter((item) => ['/mentions-legales', '/admin'].includes(item.href)).map(
                (item) => (
                  <Link href={item.href} key={item.href}>
                    {item.label}
                  </Link>
                ),
              )}
            </nav>
          </div>
        </div>
      </footer>
    </div>
  )
}
