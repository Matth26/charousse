'use client'

import { DefaultCell } from '@payloadcms/ui'
import type { DefaultCellComponentProps, SelectFieldClient } from 'payload'
import React from 'react'

const tones: Record<string, string> = {
  active: 'success',
  cancelled: 'error',
  expired: 'warning',
  paid: 'success',
  pending: 'warning',
}

export default function StatusCell(props: DefaultCellComponentProps<SelectFieldClient>) {
  const tone = tones[props.cellData]

  return (
    <span
      style={{
        background: tone ? `var(--theme-${tone}-100)` : 'var(--theme-elevation-100)',
        borderRadius: '1rem',
        color: tone ? `var(--theme-${tone}-800)` : 'var(--theme-elevation-800)',
        display: 'inline-flex',
        fontSize: '0.875rem',
        lineHeight: 1.5,
        padding: '0.125rem 0.5rem',
      }}
    >
      <DefaultCell {...props} />
    </span>
  )
}
