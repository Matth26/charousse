import { Body, Button, Column, Container, Head, Html, Img, Link, Preview, Row, Section, Text } from 'react-email'
import React from 'react'

import type { SeasonalIssue } from '@/payload-types'

import { EmailFooter } from './components/EmailFooter'
import { EmailHeader } from './components/EmailHeader'
import { renderSeasonalBlocks } from './renderSeasonalBlocks'

type Props = {
  hero: { alt: string; height?: number; src: string; width?: number } | null
  issue: SeasonalIssue
  publicIssueURL: string
  siteURL: URL
}

export function SeasonalIssueEmail({ hero, issue, publicIssueURL, siteURL }: Props) {
  const intro = issue.emailIntro?.trim() || issue.excerpt
  const previewText = issue.emailPreviewText?.trim() || intro
  const webLinkLabel = issue.emailWebLinkLabel?.trim() || 'Lire cette rubrique sur le site'

  return (
    <Html lang="fr">
      <Head />
      <Preview>{previewText}</Preview>
      <Body style={{ backgroundColor: '#f5f1eb', margin: '0', padding: '0' }}>
        <Container style={{ backgroundColor: '#ffffff', margin: '0 auto', maxWidth: '600px' }}>
          {/* Outlook ignores padding on tables (Container, Section), so it lives on this inner <td>. */}
          <Row>
            <Column style={{ padding: '26px 28px 34px' }}>
              <Section style={{ textAlign: 'center' }}>
                <Link href="{{ mirror }}" style={{ color: '#6d665f', fontFamily: 'Arial, Helvetica, sans-serif', fontSize: '12px' }}>
                  Voir cet email dans le navigateur
                </Link>
              </Section>
              <Section style={{ paddingTop: '22px' }}>
                <EmailHeader />
              </Section>
              <Section style={{ paddingTop: '28px' }}>
                <Text style={{ color: '#2d2925', fontFamily: 'Georgia, Times New Roman, serif', fontSize: '36px', fontWeight: 500, lineHeight: '1.15', margin: '0 0 18px' }}>
                  {issue.title}
                </Text>
                {hero ? (
                  <Img alt={hero.alt} height={hero.height} src={hero.src} style={{ borderRadius: '4px', display: 'block', height: 'auto', width: '100%' }} width={hero.width} />
                ) : null}
                <Section style={{ borderLeft: '2px solid #a74928', margin: '22px 0 10px', paddingLeft: '18px' }}>
                  <Text style={{ color: '#2d2925', fontFamily: 'Georgia, Times New Roman, serif', fontSize: '21px', fontStyle: 'italic', lineHeight: '30px', margin: '0' }}>
                    {intro}
                  </Text>
                </Section>
              </Section>
              <Section>{renderSeasonalBlocks(issue.blocks, siteURL)}</Section>
              <Section style={{ borderTop: '1px solid #ded7ce', marginTop: '34px', paddingTop: '18px' }}>
                <Text style={{ color: '#6d665f', fontFamily: 'Georgia, Times New Roman, serif', fontSize: '16px', fontStyle: 'italic', lineHeight: '24px', margin: '0' }}>
                  À bientôt,<br />
                  <strong style={{ color: '#2d2925', fontSize: '18px', fontWeight: 500 }}>L’équipe de Charousse</strong>
                </Text>
              </Section>
              <Section style={{ marginTop: '30px', textAlign: 'center' }}>
                <Button href={publicIssueURL} style={{ backgroundColor: '#a74928', borderRadius: '3px', color: '#ffffff', fontFamily: 'Arial, Helvetica, sans-serif', fontSize: '14px', fontWeight: 'bold', padding: '13px 20px', textDecoration: 'none' }}>
                  {webLinkLabel}
                </Button>
              </Section>
              <EmailFooter siteURL={siteURL} />
            </Column>
          </Row>
        </Container>
      </Body>
    </Html>
  )
}
