import { CalendarDays, Check, Compass, Mountain, Users } from 'lucide-react'
import type {
  BudgetEntry,
  CurrencyCode,
  EquipmentItem,
  Expedition,
  ExpeditionDocument,
  ExpeditionParticipant,
  Meal,
  Waypoint,
} from '../types'
import { formatDate } from '../utils/date'
import { formatCurrency } from '../utils/currency'
import { formatDistance, formatElevation, type UnitSystem } from '../utils/units'

type MissionBriefProps = {
  expedition: Expedition
  documents: ExpeditionDocument[]
  equipment: EquipmentItem[]
  packedIds: string[]
  meals: Meal[]
  budgetEntries: BudgetEntry[]
  participants: ExpeditionParticipant[]
  currency: CurrencyCode
  language: 'de' | 'en'
  units: UnitSystem
}

function RouteProfile({ waypoints, language, units }: {
  waypoints: Waypoint[]
  language: 'de' | 'en'
  units: UnitSystem
}) {
  if (waypoints.length < 2) {
    return (
      <div className="brief-empty">
        {language === 'en' ? 'Add at least two waypoints to show the route profile.' : 'Füge mindestens zwei Wegpunkte für das Höhenprofil hinzu.'}
      </div>
    )
  }

  const maximumDistance = Math.max(...waypoints.map((waypoint) => waypoint.distance), 0)
  const minimumElevation = Math.min(...waypoints.map((waypoint) => waypoint.elevation))
  const elevationRange = Math.max(...waypoints.map((waypoint) => waypoint.elevation)) - minimumElevation
  const points = waypoints.map((waypoint, index) => {
    const progress = maximumDistance > 0
      ? waypoint.distance / maximumDistance
      : index / (waypoints.length - 1)
    const elevation = elevationRange > 0
      ? (waypoint.elevation - minimumElevation) / elevationRange
      : 0.5
    return { x: 32 + progress * 616, y: 138 - elevation * 100 }
  })

  return (
    <figure className="brief-chart">
      <svg viewBox="0 0 680 180" role="img" aria-label={language === 'en' ? 'Route elevation profile' : 'Höhenprofil der Route'}>
        {[38, 88, 138].map((y) => <line key={y} x1="32" x2="648" y1={y} y2={y} className="brief-chart-grid" />)}
        <polygon points={`32,150 ${points.map(({ x, y }) => `${x},${y}`).join(' ')} 648,150`} className="brief-chart-area" />
        <polyline points={points.map(({ x, y }) => `${x},${y}`).join(' ')} className="brief-chart-line" />
        {points.map(({ x, y }, index) => (
          <g key={waypoints[index].id}>
            <circle cx={x} cy={y} r="5" className="brief-chart-point" />
            <text x={x} y={Math.max(20, y - 11)} textAnchor="middle" className="brief-chart-label">{index + 1}</text>
          </g>
        ))}
        <text x="32" y="171" className="brief-chart-axis">{formatDistance(0, units)}</text>
        <text x="648" y="171" textAnchor="end" className="brief-chart-axis">{formatDistance(maximumDistance, units)}</text>
      </svg>
      <figcaption>{language === 'en' ? 'Schematic profile from saved waypoint distances and elevations; not a topographic map.' : 'Schematisches Profil aus den gespeicherten Distanzen und Höhen; keine topografische Karte.'}</figcaption>
    </figure>
  )
}

export function MissionBrief({
  expedition,
  documents,
  equipment,
  packedIds,
  meals,
  budgetEntries,
  participants,
  currency,
  language,
  units,
}: MissionBriefProps) {
  const en = language === 'en'
  const waypoints = expedition.waypoints ?? []
  const selectedEquipment = equipment.filter((item) => expedition.equipmentIds?.includes(item.id))
  const budgetTotal = budgetEntries.reduce((total, entry) => total + entry.amount, 0)
  const completedDocuments = documents.filter((document) => document.completed).length
  const elevationGain = waypoints.slice(1).reduce(
    (total, waypoint, index) => total + Math.max(0, waypoint.elevation - waypoints[index].elevation),
    0,
  )
  const shoppingList = Array.from(new Set(meals.flatMap((meal) => meal.ingredients.map((item) => item.trim()).filter(Boolean))))

  return (
    <article className="mission-brief-print">
      <header className="brief-cover">
        <div className="brief-brand-row">
          <div className="brief-brand"><span className="brief-brand-mark">TM</span><span>TOUREN MANAGER</span></div>
          <span className="brief-status">{expedition.status}</span>
        </div>
        <p className="brief-kicker">{en ? 'EXPEDITION DOSSIER' : 'EXPEDITIONSDOSSIER'}</p>
        <h1>{expedition.name}</h1>
        <p className="brief-region">{expedition.region || (en ? 'Region not specified' : 'Keine Region angegeben')}</p>
        <div className="brief-metrics">
          <div className="brief-metric">
            <CalendarDays aria-hidden="true" size={17} />
            <span>{en ? 'DATES' : 'ZEITRAUM'}</span>
            <strong>{formatDate(expedition.startDate, language)} – {formatDate(expedition.endDate, language)}</strong>
          </div>
          <div className="brief-metric">
            <Compass aria-hidden="true" size={17} />
            <span>{en ? 'DISTANCE' : 'DISTANZ'}</span>
            <strong>{expedition.distance || '—'}</strong>
          </div>
          <div className="brief-metric">
            <Mountain aria-hidden="true" size={17} />
            <span>{en ? 'ELEVATION GAIN' : 'HÖHENMETER'}</span>
            <strong>{formatElevation(elevationGain, units)}</strong>
          </div>
          <div className="brief-metric">
            <Users aria-hidden="true" size={17} />
            <span>{en ? 'TEAM' : 'TEAM'}</span>
            <strong>{participants.length} {en ? 'people' : 'Personen'}</strong>
          </div>
        </div>
      </header>

      <section className="brief-section">
        <div className="brief-section-heading"><span>01</span><div><h2>{en ? 'Route plan' : 'Routenplan'}</h2><p>{en ? 'Stages, distances and elevation' : 'Etappen, Distanzen und Höhen'}</p></div></div>
        <RouteProfile waypoints={waypoints} language={language} units={units} />
        {waypoints.length > 0 ? (
          <div className="brief-table-wrap">
            <table className="brief-table">
              <thead><tr><th>{en ? 'Waypoint' : 'Wegpunkt'}</th><th>{en ? 'Type' : 'Typ'}</th><th>{en ? 'Distance' : 'Distanz'}</th><th>{en ? 'Elevation' : 'Höhe'}</th><th>Koordinaten</th></tr></thead>
              <tbody>
                {waypoints.map((waypoint, index) => (
                  <tr key={waypoint.id}>
                    <td><span className="brief-number">{String(index + 1).padStart(2, '0')}</span>{waypoint.name}</td>
                    <td>{waypoint.type}</td>
                    <td>{formatDistance(waypoint.distance, units)}</td>
                    <td>{formatElevation(waypoint.elevation, units)}</td>
                    <td className="brief-coordinate">{waypoint.utm ?? (waypoint.latitude !== undefined && waypoint.longitude !== undefined
                      ? `${waypoint.latitude.toFixed(5)}, ${waypoint.longitude.toFixed(5)}`
                      : '—')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <p className="brief-empty">{en ? 'No waypoints added yet.' : 'Noch keine Wegpunkte angelegt.'}</p>}
      </section>

      <section className="brief-section">
        <div className="brief-section-heading"><span>02</span><div><h2>{en ? 'Team' : 'Teilnehmer'}</h2><p>{en ? 'Expedition roster' : 'Besetzung der Expedition'}</p></div></div>
        {participants.length > 0 ? (
          <div className="brief-people-grid">
            {participants.map((participant, index) => (
              <div key={participant.id} className="brief-person">
                <span className="brief-person-number">{String(index + 1).padStart(2, '0')}</span>
                <span><strong>{participant.name}</strong><small>{participant.role || (en ? 'Participant' : 'Teilnehmer')}</small></span>
              </div>
            ))}
          </div>
        ) : <p className="brief-empty">{en ? 'No participants have been added.' : 'Noch keine Teilnehmer eingetragen.'}</p>}
      </section>

      <section className="brief-section">
        <div className="brief-section-heading"><span>03</span><div><h2>{en ? 'Equipment' : 'Ausrüstung'}</h2><p>{en ? 'Packing checklist' : 'Packübersicht'}</p></div></div>
        {selectedEquipment.length > 0 ? (
          <div className="brief-table-wrap">
            <table className="brief-table">
              <thead><tr><th>{en ? 'Item' : 'Gegenstand'}</th><th>{en ? 'Category' : 'Kategorie'}</th><th>{en ? 'Quantity' : 'Menge'}</th><th>{en ? 'Packed' : 'Gepackt'}</th></tr></thead>
              <tbody>{selectedEquipment.map((item) => {
                const packed = packedIds.includes(item.id)
                return <tr key={item.id}><td>{item.name}{item.notes && <small className="brief-subline">{item.notes}</small>}</td><td>{item.category}</td><td>{item.quantity}×</td><td><span className={packed ? 'brief-pill brief-pill-done' : 'brief-pill'}>{packed ? (en ? 'Packed' : 'Gepackt') : (en ? 'To pack' : 'Einpacken')}</span></td></tr>
              })}</tbody>
            </table>
          </div>
        ) : <p className="brief-empty">{en ? 'No equipment assigned.' : 'Keine Ausrüstung zugewiesen.'}</p>}
      </section>

      <section className="brief-section">
        <div className="brief-section-heading"><span>04</span><div><h2>{en ? 'Food plan' : 'Verpflegung'}</h2><p>{en ? 'Meals and shopping list' : 'Mahlzeiten und Einkaufsliste'}</p></div></div>
        {meals.length > 0 ? (
          <div className="brief-meal-grid">
            {meals.map((meal) => <div key={meal.id} className="brief-meal"><div><strong>{meal.title}</strong><span>{meal.day}</span></div><p>{meal.detail}</p>{meal.ingredients.length > 0 && <small>{meal.ingredients.join(' · ')}</small>}</div>)}
          </div>
        ) : <p className="brief-empty">{en ? 'No meals planned.' : 'Noch keine Mahlzeiten geplant.'}</p>}
        {shoppingList.length > 0 && <div className="brief-shopping"><h3>{en ? 'Shopping list' : 'Einkaufsliste'}</h3><div>{shoppingList.map((item) => <span key={item}><Check aria-hidden="true" size={13} />{item}</span>)}</div></div>}
      </section>

      <section className="brief-section">
        <div className="brief-section-heading"><span>05</span><div><h2>{en ? 'Budget' : 'Budget'}</h2><p>{en ? 'Planned costs · ' : 'Geplante Kosten · '}{currency}</p></div><strong className="brief-budget-total">{formatCurrency(budgetTotal, currency, language)}</strong></div>
        {budgetEntries.length > 0 ? (
          <div className="brief-table-wrap">
            <table className="brief-table">
              <thead><tr><th>{en ? 'Item' : 'Posten'}</th><th>{en ? 'Category' : 'Kategorie'}</th><th>{en ? 'Amount' : 'Betrag'}</th></tr></thead>
              <tbody>{budgetEntries.map((entry: BudgetEntry) => <tr key={entry.id}><td>{entry.name}</td><td>{entry.category}</td><td>{formatCurrency(entry.amount, currency, language)}</td></tr>)}</tbody>
              <tfoot><tr><th colSpan={2}>{en ? 'Planned total' : 'Gesamtsumme'}</th><th>{formatCurrency(budgetTotal, currency, language)}</th></tr></tfoot>
            </table>
          </div>
        ) : <p className="brief-empty">{en ? 'No budget entries recorded.' : 'Noch keine Budgetposten erfasst.'}</p>}
      </section>

      <section className="brief-section">
        <div className="brief-section-heading"><span>06</span><div><h2>{en ? 'Documents' : 'Dokumente'}</h2><p>{completedDocuments}/{documents.length} {en ? 'ready' : 'erledigt'}</p></div></div>
        {documents.length > 0 ? (
          <div className="brief-document-grid">
            {documents.map((document) => <div key={document.id} className="brief-document"><span className={document.completed ? 'brief-check brief-check-done' : 'brief-check'}>{document.completed ? '✓' : ''}</span><span><strong>{document.name}</strong><small>{document.category}{document.attachmentId ? ` · ${en ? 'File attached' : 'Datei angehängt'}` : ''}</small></span><span className={document.completed ? 'brief-document-status is-done' : 'brief-document-status'}>{document.completed ? (en ? 'Ready' : 'Bereit') : (en ? 'Open' : 'Offen')}</span></div>)}
          </div>
        ) : <p className="brief-empty">{en ? 'No documents recorded.' : 'Noch keine Dokumente erfasst.'}</p>}
      </section>

      <footer className="brief-footer">
        <span>TOUREN MANAGER · {en ? 'LOCAL EXPEDITION DOSSIER' : 'LOKALES EXPEDITIONSDOSSIER'}</span>
        <span>{expedition.name} · {formatDate(expedition.startDate, language)}</span>
      </footer>
    </article>
  )
}
