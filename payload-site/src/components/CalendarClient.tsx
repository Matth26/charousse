'use client'

import Link from 'next/link'
import React, { useMemo, useState } from 'react'

import { compactRange, monthLabel, parseStageDate } from '@/lib/dates'
import { EMAIL } from '@/lib/site'
import { stageTag, type StageTag } from '@/lib/stage-tag'
import type { StageSummary } from '@/lib/stages'

type PreparedStage = StageSummary & {
  end: Date
  start: Date
  tag: StageTag
}

type MonthGroup = {
  key: string
  label: string
  stages: PreparedStage[]
}

// Ordre stable des filtres ; seules les disciplines presentes sont affichees.
const FILTER_ORDER: { key: StageTag['key']; label: string }[] = [
  { key: 'yoga', label: 'Yoga' },
  { key: 'qigong', label: 'Qi gong' },
  { key: 'meditation', label: 'Méditation' },
  { key: 'retraite', label: 'Retraite' },
  { key: 'default', label: 'Autres' },
]

function prepareStages(stages: StageSummary[]): PreparedStage[] {
  const now = new Date()
  const todayUTC = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())

  return stages
    .map((stage) => {
      const start = parseStageDate(stage.startDate)
      const end = parseStageDate(stage.endDate) || start
      if (!start || !end) return null
      return { ...stage, end, start, tag: stageTag(`${stage.title} ${stage.summary || ''}`) }
    })
    .filter((stage): stage is PreparedStage => Boolean(stage))
    .filter((stage) => stage.end.getTime() >= todayUTC)
    .sort((a, b) => a.start.getTime() - b.start.getTime())
}

function groupByMonth(stages: PreparedStage[]): MonthGroup[] {
  const groups: MonthGroup[] = []

  for (const stage of stages) {
    const monthIndex = stage.start.getUTCMonth()
    const year = stage.start.getUTCFullYear()
    const key = `${year}-${monthIndex}`
    const last = groups[groups.length - 1]

    if (last && last.key === key) {
      last.stages.push(stage)
    } else {
      groups.push({ key, label: monthLabel(monthIndex, year), stages: [stage] })
    }
  }

  return groups
}

export function CalendarClient({ stages }: { stages: StageSummary[] }) {
  const prepared = useMemo(() => prepareStages(stages), [stages])
  const [active, setActive] = useState<StageTag['key'] | 'tout'>('tout')

  const filters = useMemo(
    () => FILTER_ORDER.filter((filter) => prepared.some((stage) => stage.tag.key === filter.key)),
    [prepared],
  )

  const visible = active === 'tout' ? prepared : prepared.filter((stage) => stage.tag.key === active)
  const groups = groupByMonth(visible)

  if (prepared.length === 0) {
    return (
      <div className="wrap cal">
        <p className="empty rv">
          Aucun stage n’est programmé pour le moment. Écrivez-nous à{' '}
          <a href={`mailto:${EMAIL}`}>{EMAIL}</a> pour organiser un séjour ou proposer un stage.
        </p>
      </div>
    )
  }

  return (
    <div className="wrap cal">
      {filters.length > 1 ? (
        <div className="cal-filtres" role="group" aria-label="Filtrer par discipline">
          <button
            aria-pressed={active === 'tout'}
            className={active === 'tout' ? 'cal-filtre is-active' : 'cal-filtre'}
            onClick={() => setActive('tout')}
            type="button"
          >
            Tout
          </button>
          {filters.map((filter) => (
            <button
              aria-pressed={active === filter.key}
              className={active === filter.key ? 'cal-filtre is-active' : 'cal-filtre'}
              key={filter.key}
              onClick={() => setActive(filter.key)}
              type="button"
            >
              {filter.label}
            </button>
          ))}
        </div>
      ) : null}

      {groups.map((group) => (
        <section className="cal__month" key={group.key}>
          <h2 className="cal__month-label">{group.label}</h2>
          {group.stages.map((stage) => {
            const isRange = stage.start.getTime() !== stage.end.getTime()
            const meta = stage.organizer?.name
              ? `${stage.tag.label.toLowerCase()} · ${stage.organizer.name}`
              : stage.tag.label.toLowerCase()

            return (
              <Link className="stage" href={`/stages/${stage.slug}`} key={stage.id}>
                <span className="stage__dates">
                  {compactRange(stage.start, isRange ? stage.end : null)}
                </span>
                <div className="stage__body">
                  <h3 className="stage__titre">{stage.title}</h3>
                  {stage.summary ? <p className="stage__desc">{stage.summary}</p> : null}
                </div>
                <span className="stage__meta">
                  {meta}
                  {stage.status === 'full' ? <span className="stage__complet">complet</span> : null}
                </span>
                <span aria-hidden="true" className="stage__fleche">
                  →
                </span>
              </Link>
            )
          })}
        </section>
      ))}
    </div>
  )
}
