import { Link, Section, Text } from 'react-email'
import React from 'react'

export function EmailFooter() {
  return (
    <Section style={{ borderTop: '1px solid #ded7ce', marginTop: '36px', paddingTop: '20px' }}>
      <Text
        style={{
          color: '#6d665f',
          fontFamily: 'Arial, Helvetica, sans-serif',
          fontSize: '12px',
          lineHeight: '18px',
          margin: '0 0 10px',
          textAlign: 'center',
        }}
      >
        Association Charousse Terre d’Avenir · Vallée de la Sye, Vercors
      </Text>
      <Text
        style={{
          color: '#6d665f',
          fontFamily: 'Arial, Helvetica, sans-serif',
          fontSize: '12px',
          lineHeight: '18px',
          margin: '0',
          textAlign: 'center',
        }}
      >
        <Link href="{{ unsubscribe }}" style={{ color: '#6d665f', textDecoration: 'underline' }}>
          Se désinscrire de ces nouvelles
        </Link>
      </Text>
    </Section>
  )
}
