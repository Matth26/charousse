'use client'

import Link from 'next/link'
import React, { useMemo, useState } from 'react'

import {
  compactRange,
  compactRangeTokens,
  formatStageHours,
  formatTime,
  monthLabel,
  parseStageDate,
} from '@/lib/dates'
import { EMAIL } from '@/lib/site'
import type { CalendarStage } from '@/lib/stages'

type PreparedStage = CalendarStage & {
  end: Date
  start: Date
}

type MonthGroup = {
  key: string
  label: string
  stages: PreparedStage[]
}

const WEEKDAYS = ['lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.', 'dim.']

// Creneaux libres et fermetures : un libelle et un style a part dans le calendrier.
const KINDS: Partial<Record<string, { label: string; modifier: string }>> = {
  available: { label: 'Libre pour un stage', modifier: 'libre' },
  closed: { label: 'Maison fermée', modifier: 'ferme' },
}

// Prepare tous les stages recus (la grille montre aussi ceux deja passes du
// mois en cours) ; le tri d exclusion des stages passes se fait ensuite, cote
// liste seulement.
function prepareStages(stages: CalendarStage[]): PreparedStage[] {
  return stages
    .map((stage) => {
      const start = parseStageDate(stage.startDate)
      const end = parseStageDate(stage.endDate) || start
      if (!start || !end) return null
      return { ...stage, end, start }
    })
    .filter((stage): stage is PreparedStage => Boolean(stage))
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

function normalize(value: string): string {
  return value.replace(/\s+/g, ' ').trim().toLocaleLowerCase('fr')
}

function StageRow({ stage }: { stage: PreparedStage }) {
  const isRange = stage.start.getTime() !== stage.end.getTime()
  // Sur plusieurs jours, ce sont les horaires habituels : ils restent sur la fiche.
  const hours = isRange ? '' : formatStageHours(stage)
  const kind = KINDS[stage.kind || '']
  const meta = kind ? kind.label : stage.organizerName
  const showSummary =
    Boolean(stage.summary) && normalize(stage.summary || '') !== normalize(stage.title)

  return (
    <Link className={kind ? `stage stage--${kind.modifier}` : 'stage'} href={`/stages/${stage.slug}`}>
      <span className="stage__dates">
        {compactRangeTokens(stage.start, isRange ? stage.end : null).map((token, index) =>
          token.weekday ? (
            <span className="stage__jour" key={index}>
              {token.text}
            </span>
          ) : (
            <React.Fragment key={index}>{token.text}</React.Fragment>
          ),
        )}
        {hours ? <span className="stage__heures">{hours}</span> : null}
      </span>
      <div className="stage__body">
        <h3 className="stage__titre">{stage.title}</h3>
        {showSummary ? <p className="stage__desc">{stage.summary}</p> : null}
      </div>
      <span className="stage__meta">
        {meta ? meta : null}
        {stage.status === 'full' ? <span className="stage__complet">complet</span> : null}
      </span>
      <span aria-hidden="true" className="stage__fleche">
        →
      </span>
    </Link>
  )
}

type BarSegment = {
  continuesLeft: boolean
  continuesRight: boolean
  /** Bord droit, en colonnes fractionnaires (0 a 7). */
  endCol: number
  isRange: boolean
  lane: number
  stage: PreparedStage
  /** Bord gauche, en colonnes fractionnaires (0 a 7). */
  startCol: number
}

type WeekRow = {
  days: (number | null)[]
  lanes: number
  segments: BarSegment[]
}

// '17:00' -> 17/24 de la journee.
function dayFraction(time: string | null | undefined, fallback: number) {
  if (!time || !/^\d{1,2}:\d{2}$/.test(time.trim())) return fallback
  const [hours, minutes] = time.trim().split(':').map(Number)
  return Math.min(Math.max((hours + minutes / 60) / 24, 0), 1)
}

// Largeur minimale d une barre, en colonnes : une barre etroite reste cliquable.
const MIN_BAR = 0.2

function buildWeeks(year: number, month: number, events: PreparedStage[]): WeekRow[] {
  const offset = (new Date(Date.UTC(year, month, 1)).getUTCDay() + 6) % 7
  const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate()
  const monthStart = Date.UTC(year, month, 1)
  const monthEnd = Date.UTC(year, month, daysInMonth)
  const weekCount = Math.ceil((offset + daysInMonth) / 7)

  return Array.from({ length: weekCount }, (_, week) => {
    const days = Array.from({ length: 7 }, (_, col) => {
      const day = week * 7 + col - offset + 1
      return day >= 1 && day <= daysInMonth ? day : null
    })

    const segments: BarSegment[] = []
    // Fin (en colonnes) de la derniere barre posee sur chaque ligne.
    const laneEnds: number[] = []
    for (const stage of events) {
      const startDay = stage.start.getTime() < monthStart ? 1 : stage.start.getUTCDate()
      const endDay = stage.end.getTime() > monthEnd ? daysInMonth : stage.end.getUTCDate()
      const startIndex = offset + startDay - 1
      const endIndex = offset + endDay - 1
      const weekStart = week * 7
      const weekEnd = weekStart + 6
      if (endIndex < weekStart || startIndex > weekEnd) continue

      const continuesLeft = startIndex < weekStart || stage.start.getTime() < monthStart
      const continuesRight = endIndex > weekEnd || stage.end.getTime() > monthEnd
      const isRange = stage.start.getTime() !== stage.end.getTime()
      // Arrivee a 17h : la barre part aux 17/24 de la case du premier jour.
      const startCol =
        Math.max(startIndex, weekStart) -
        weekStart +
        (isRange && !continuesLeft ? dayFraction(stage.startTime, 0) : 0)
      const endCol = Math.max(
        Math.min(endIndex, weekEnd) -
          weekStart +
          (isRange && !continuesRight ? dayFraction(stage.endTime, 1) : 1),
        startCol + MIN_BAR,
      )

      // Rangement glouton : chaque barre prend la plus basse ligne deja liberee,
      // les stages qui se suivent dans la semaine partagent donc la meme ligne.
      let lane = laneEnds.findIndex((laneEnd) => laneEnd <= startCol)
      if (lane < 0) lane = laneEnds.length
      laneEnds[lane] = endCol

      segments.push({ continuesLeft, continuesRight, endCol, isRange, lane, stage, startCol })
    }

    return { days, lanes: laneEnds.length, segments }
  })
}

function MonthView({ stages, todayISO }: { stages: PreparedStage[]; todayISO: string }) {
  // « Aujourd hui » vient du serveur (heure de Paris) : pas de decalage UTC ni
  // d ecart d hydratation.
  const [todayYear, todayMonthNumber, todayDay] = todayISO.split('-').map(Number)
  const todayMonth = todayMonthNumber - 1
  const todayUTC = Date.UTC(todayYear, todayMonth, todayDay)

  // Navigation bornee : du mois courant au mois du dernier stage a venir.
  const firstKey = todayYear * 12 + todayMonth
  const lastKey = stages.reduce(
    (max, stage) => Math.max(max, stage.end.getUTCFullYear() * 12 + stage.end.getUTCMonth()),
    firstKey,
  )
  const initialKey = stages.length
    ? Math.min(
        Math.max(stages[0].start.getUTCFullYear() * 12 + stages[0].start.getUTCMonth(), firstKey),
        lastKey,
      )
    : firstKey

  const [monthKey, setMonthKey] = useState(initialKey)

  const year = Math.floor(monthKey / 12)
  const month = monthKey % 12
  const monthStart = Date.UTC(year, month, 1)
  const monthEnd = Date.UTC(year, month + 1, 0)

  const events = stages.filter(
    (stage) => stage.start.getTime() <= monthEnd && stage.end.getTime() >= monthStart,
  )
  const weeks = buildWeeks(year, month, events)

  const changeMonth = (delta: number) => {
    setMonthKey((key) => Math.min(Math.max(key + delta, firstKey), lastKey))
  }

  return (
    <div className="cal-mois">
      <div className="cal-mois__entete">
        <h2 aria-live="polite" className="cal__month-label">
          <span className="sr-only">Grille du mois : </span>
          {monthLabel(month, year)}
        </h2>
        <div className="cal-mois__nav">
          <button
            aria-label="Mois précédent"
            className="cal-mois__fleche"
            disabled={monthKey <= firstKey}
            onClick={() => changeMonth(-1)}
            type="button"
          >
            ←
          </button>
          <button
            aria-label="Mois suivant"
            className="cal-mois__fleche"
            disabled={monthKey >= lastKey}
            onClick={() => changeMonth(1)}
            type="button"
          >
            →
          </button>
        </div>
      </div>

      <div aria-hidden="true" className="cal-grille__jours">
        {WEEKDAYS.map((day) => (
          <span className="cal-grille__jour" key={day}>
            {day}
          </span>
        ))}
      </div>

      {weeks.map((week, weekIndex) => {
        const cellHeight = Math.max(86, 56 + week.lanes * 30)
        return (
          <div className="cal-grille__semaine" key={weekIndex}>
            {week.days.map((day, col) => {
              const isToday =
                day !== null && year === todayYear && month === todayMonth && day === todayDay
              return (
                <div
                  aria-current={isToday ? 'date' : undefined}
                  className={isToday ? 'cal-grille__case est-aujourdhui' : 'cal-grille__case'}
                  key={col}
                  style={{ minHeight: cellHeight }}
                >
                  {isToday ? (
                    <>
                      <span className="sr-only">Aujourd’hui, </span>
                      <span className="cal-grille__aujourdhui">{day}</span>
                    </>
                  ) : (
                    day
                  )}
                </div>
              )
            })}
            {week.segments.map((segment) => {
              const { endCol, isRange, startCol } = segment
              const isPast = segment.stage.end.getTime() < todayUTC
              const kind = KINDS[segment.stage.kind || '']
              const hours = formatStageHours(segment.stage)
              const padLeft = segment.continuesLeft ? 0 : 5
              const padRight = segment.continuesRight ? 0 : 5
              const radius = `${segment.continuesLeft ? 0 : 3}px ${segment.continuesRight ? 0 : 3}px ${segment.continuesRight ? 0 : 3}px ${segment.continuesLeft ? 0 : 3}px`
              return (
                <Link
                  aria-label={`${segment.stage.title}${kind ? `, ${kind.label}` : ''}, ${compactRange(segment.stage.start, isRange ? segment.stage.end : null)}${hours ? `, ${hours}` : ''}`}
                  className={`cal-barre${isPast ? ' est-passe' : ''}${kind ? ` cal-barre--${kind.modifier}` : ''}${isRange ? '' : ' cal-barre--court'}`}
                  href={`/stages/${segment.stage.slug}`}
                  key={`${segment.stage.id}-${segment.lane}`}
                  style={{
                    borderRadius: radius,
                    bottom: 10 + segment.lane * 30,
                    left: `calc(${(startCol / 7) * 100}% + ${padLeft}px)`,
                    width: `max(calc(${((endCol - startCol) / 7) * 100}% - ${padLeft + padRight}px), 14px)`,
                  }}
                >
                  {segment.continuesLeft ? '… ' : ''}
                  {!isRange && segment.stage.startTime ? `${formatTime(segment.stage.startTime)} ` : ''}
                  {segment.stage.title}
                </Link>
              )
            })}
          </div>
        )
      })}
    </div>
  )
}

export function CalendarClient({
  contactEmail,
  stages,
  todayISO,
  upcoming,
}: {
  contactEmail?: string | null
  stages: CalendarStage[]
  todayISO: string
  upcoming: CalendarStage[]
}) {
  const email = contactEmail || EMAIL
  // stages = tout le mois en cours et au dela (grille) ; upcoming = les
  // prochains stages seulement (liste), identiques au reste du site.
  const prepared = useMemo(() => prepareStages(stages), [stages])
  const preparedUpcoming = useMemo(() => prepareStages(upcoming), [upcoming])

  const groups = groupByMonth(preparedUpcoming)

  return (
    <div className="wrap cal">
      {prepared.length ? <MonthView stages={prepared} todayISO={todayISO} /> : null}

      {/* Aussi quand la grille n a que des stages passes : sous 640px, elle est masquee. */}
      {groups.length === 0 ? (
        <p className="empty">
          Aucun stage n’est programmé pour le moment. Écrivez-nous à{' '}
          <a href={`mailto:${email}`}>{email}</a> pour organiser un séjour ou proposer un stage.
        </p>
      ) : (
        groups.map((group) => (
          <section className="cal__month" key={group.key}>
            <h2 className="cal__month-label">{group.label}</h2>
            {group.stages.map((stage) => (
              <StageRow key={stage.id} stage={stage} />
            ))}
          </section>
        ))
      )}
    </div>
  )
}
