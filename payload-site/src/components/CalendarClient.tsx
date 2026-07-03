import Link from 'next/link'
import React from 'react'

import { compactRange, monthLabel, parseStageDate } from '@/lib/dates'
import { EMAIL } from '@/lib/site'
import { stageTag } from '@/lib/stage-tag'
import type { StageSummary } from '@/lib/stages'

type PreparedStage = StageSummary & {
  end: Date
  start: Date
}

type MonthGroup = {
  key: string
  label: string
  stages: PreparedStage[]
}

function prepareStages(stages: StageSummary[]): PreparedStage[] {
  const now = new Date()
  const todayUTC = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())

  return stages
    .map((stage) => {
      const start = parseStageDate(stage.startDate)
      const end = parseStageDate(stage.endDate) || start
      return start && end ? { ...stage, end, start } : null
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
  const groups = groupByMonth(prepareStages(stages))

  if (groups.length === 0) {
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
      {groups.map((group) => (
        <section className="cal__month rv" key={group.key}>
          <h2 className="cal__month-label">{group.label}</h2>
          {group.stages.map((stage) => {
            const tag = stageTag(`${stage.title} ${stage.summary || ''}`)
            const isRange = stage.start.getTime() !== stage.end.getTime()
            const meta = stage.organizer?.name
              ? `${tag.label.toLowerCase()} · ${stage.organizer.name}`
              : tag.label.toLowerCase()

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
