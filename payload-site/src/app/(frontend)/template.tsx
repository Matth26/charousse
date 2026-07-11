import React from 'react'

// template.tsx est remonte a chaque navigation (contrairement a layout.tsx) :
// l animation CSS .route-fade se rejoue donc a chaque changement de page.
export default function FrontendTemplate({ children }: { children: React.ReactNode }) {
  return <div className="route-fade">{children}</div>
}
