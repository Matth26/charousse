export type StageTag = {
  key: 'default' | 'meditation' | 'qigong' | 'retraite' | 'yoga'
  label: string
}

export function stageTag(text?: string | null): StageTag {
  const value = (text || '').toLowerCase()

  if (value.includes('qi gong') || value.includes('qi-gong') || value.includes('qigong')) {
    return { key: 'qigong', label: 'Qi gong' }
  }

  if (value.includes('yoga')) return { key: 'yoga', label: 'Yoga' }

  if (value.includes('méditation') || value.includes('meditation') || value.includes('vipassana')) {
    return { key: 'meditation', label: 'Méditation' }
  }

  if (value.includes('retraite')) return { key: 'retraite', label: 'Retraite' }
  if (value.includes('chant') || value.includes('védique') || value.includes('vedique')) {
    return { key: 'default', label: 'Chant' }
  }
  if (value.includes('danse')) return { key: 'default', label: 'Danse' }

  return { key: 'default', label: 'Stage' }
}
