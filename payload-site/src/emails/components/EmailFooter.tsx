import { Link, Section, Text } from 'react-email'
import React from 'react'

const textStyle = {
  color: '#6d665f',
  fontFamily: 'Arial, Helvetica, sans-serif',
  fontSize: '12px',
  lineHeight: '18px',
  textAlign: 'center' as const,
}

const linkStyle = { color: '#6d665f', textDecoration: 'underline' }

export function EmailFooter({ siteURL }: { siteURL: URL }) {
  return (
    <Section style={{ borderTop: '1px solid #ded7ce', marginTop: '36px', paddingTop: '20px' }}>
      <Text style={{ ...textStyle, margin: '0 0 10px' }}>
        Charousse Terre d’Avenir — 106 chemin du Savelat, 26400 Gigors-et-Lozeron
        <br />
        <Link href={siteURL.origin} style={linkStyle}>
          {siteURL.host}
        </Link>
      </Text>
      <Text style={{ ...textStyle, margin: '0' }}>
        <Link href="{{ unsubscribe }}" style={linkStyle}>
          Se désinscrire de ces nouvelles
        </Link>
      </Text>
    </Section>
  )
}
