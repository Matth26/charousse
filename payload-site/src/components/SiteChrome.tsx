'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import React, { useEffect, useRef, useState } from 'react'

import { NewsletterForm } from '@/components/NewsletterForm'
import { SocialLabel } from '@/components/SocialLabel'
import { FOOTER_NAV, INSTAGRAM_URL, NAV } from '@/lib/site'
import { safeHref } from '@/lib/url'

export type SiteChromeFooter = {
  copyright?: string | null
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
  const cmsSocial = (footer?.social || []).flatMap((item) => {
    const url = safeHref(item.url)
    return url ? [{ ...item, url }] : []
  })
  const social = cmsSocial.length ? cmsSocial : [{ label: 'Instagram', url: INSTAGRAM_URL }]
  const pathname = usePathname()
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const toggleRef = useRef<HTMLButtonElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  const drawerRef = useRef<HTMLElement>(null)
  const navRef = useRef<HTMLElement>(null)
  const mainRef = useRef<HTMLElement>(null)
  const footerRef = useRef<HTMLElement>(null)
  const wasOpen = useRef(false)
  // Faux quand on ferme en suivant un lien : le focus part alors vers la nouvelle page.
  const restoreFocus = useRef(true)

  useEffect(() => {
    const background = [navRef.current, mainRef.current, footerRef.current]
    document.documentElement.style.overflow = open ? 'hidden' : ''
    background.forEach((element) => {
      if (element) element.inert = open
    })

    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        restoreFocus.current = true
        setOpen(false)
      }
    }

    document.addEventListener('keydown', onKey)
    // Le focus est rendu au bouton ici, une fois la barre sortie de `inert`,
    // sauf apres un clic sur un lien de navigation.
    if (open) closeRef.current?.focus()
    else if (wasOpen.current && restoreFocus.current) toggleRef.current?.focus()
    wasOpen.current = open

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
      // threshold 0 : une section plus haute que l ecran (mobile) se revele quand meme.
      { rootMargin: '0px 0px -4% 0px', threshold: 0 },
    )

    items.forEach((element) => observer.observe(element))
    return () => observer.disconnect()
  }, [pathname])

  // Bascule la barre du mode transparent (posee sur la frise) au mode
  // papier, des les premiers pixels de defilement.
  const isHome = pathname === '/'
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const close = () => {
    restoreFocus.current = true
    setOpen(false)
  }
  const closeForNav = () => {
    restoreFocus.current = false
    setOpen(false)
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
      <a className="skip-link" href="#contenu" inert={open}>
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
        aria-label="Menu"
        aria-modal="true"
        className="drawer"
        id="site-drawer"
        inert={!open}
        onKeyDown={trapFocus}
        ref={drawerRef}
        role="dialog"
      >
        <div className="drawer__head">
          <Link className="drawer__brand" href="/" onClick={closeForNav}>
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
              onClick={closeForNav}
            >
              {item.label}
            </Link>
          ))}
          {social.map((item) => (
            <a href={item.url} key={item.url} rel="noopener noreferrer" target="_blank">
              <SocialLabel {...item} />
            </a>
          ))}
        </nav>
      </aside>

      {/* La frise de Celine Molina, identique sur toutes les pages : rendue ici, elle ne se
          recharge pas d une page a l autre. La barre est posee dans son ciel. */}
      <div className="frise">
        {isHome ? (
          <picture>
            <source
              sizes="100vw"
              srcSet="/dessins/frise-couleur-800.webp 800w, /dessins/frise-couleur-1600.webp 1600w, /dessins/frise-couleur-2400.webp 2400w"
              type="image/webp"
            />
            <img
              alt="La falaise au-dessus de Charousse, aquarelle de Céline Molina"
              className="frise__dessin"
              fetchPriority="high"
              height={1101}
              src="/dessins/frise-couleur.jpg"
              width={2400}
            />
          </picture>
        ) : (
          // Pages interieures : seul le ciel de la frise est visible, une bande legere.
          <img
            alt=""
            className="frise__dessin"
            fetchPriority="high"
            height={200}
            src="/dessins/frise-ciel.webp"
            width={1600}
          />
        )}
      </div>

      <main id="contenu" ref={mainRef} tabIndex={-1}>
        {children}
      </main>

      <footer className="pied" ref={footerRef}>
        <div className="wrap">
          <div className="pied__principal">
            <div className="pied__ecrire">
              <h2 className="label">Contact</h2>
              <p>Une question, un séjour, un stage : écrivez-nous.</p>
              <Link className="pied__contact" href="/contact">
                <svg
                  aria-hidden="true"
                  fill="none"
                  height="20"
                  stroke="currentColor"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="1.6"
                  viewBox="0 0 24 24"
                  width="20"
                >
                  <rect height="14" rx="2" width="18" x="3" y="5" />
                  <path d="m3 7 9 6 9-6" />
                </svg>
                Nous écrire
              </Link>
              {social.map((item) => (
                <a className="pied__contact" href={item.url} key={item.url} rel="noopener noreferrer" target="_blank">
                  <SocialLabel {...item} />
                </a>
              ))}
            </div>

            <div className="pied__infolettre" id="infolettre">
              <h2 className="label">Gardons le lien</h2>
              <p>Recevez à chaque saison les nouvelles de Charousse.</p>
              <NewsletterForm />
            </div>

            <div className="pied__adhesion">
              <h2 className="label">Faire vivre le lieu</h2>
              <p>Votre adhésion soutient Charousse et la vie de l’association.</p>
              <Link className="lien" href="/adhesion">
                Adhérer à l’association
              </Link>
            </div>
          </div>

          <div className="pied__bas">
            <div className="pied__credits">
              <span>
                {footer?.copyright || `© ${new Date().getFullYear()} Charousse`} · Association
                Charousse Terre d’Avenir · Dessins de{' '}
                <a href="https://celinemolina.com/" rel="noopener noreferrer" target="_blank">
                  Céline Molina
                </a>
              </span>
            </div>
            <nav aria-label="Pied de page" className="pied__liens">
              {FOOTER_NAV.filter((item) =>
                ['/vallee', '/plan', '/liens', '/mentions-legales'].includes(item.href),
              ).map((item) => (
                <Link href={item.href} key={item.href}>
                  {item.label}
                </Link>
              ))}
            </nav>
          </div>
        </div>
      </footer>
    </div>
  )
}
