import { Section, Text } from 'react-email'
import React from 'react'

export function EmailHeader() {
  return (
    <Section style={{ borderBottom: '1px solid #ded7ce', padding: '0 0 18px' }}>
      <Text
        style={{
          color: '#2d2925',
          fontFamily: 'Georgia, Times New Roman, serif',
          fontSize: '28px',
          letterSpacing: '0.02em',
          margin: '0',
          textAlign: 'center',
        }}
      >
        Charousse
      </Text>
    </Section>
  )
}
