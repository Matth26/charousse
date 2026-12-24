import React from 'react'

// Logo + « @compte » pour un lien de profil Instagram, sinon le libelle du reseau.
export function SocialLabel({ label, url }: { label: string; url: string }) {
  const handle = url.match(/instagram\.com\/([^/?#]+)/)?.[1]
  if (!handle) return <>{label}</>

  return (
    <span className="social">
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
        <rect height="18" rx="5" width="18" x="3" y="3" />
        <circle cx="12" cy="12" r="4" />
        <circle cx="17.2" cy="6.8" fill="currentColor" r="0.6" />
      </svg>
      <span className="sr-only">Instagram </span>@{handle}
    </span>
  )
}
