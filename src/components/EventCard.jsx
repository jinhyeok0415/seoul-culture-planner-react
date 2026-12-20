import { Link } from 'react-router-dom'
import { formatPeriod, getEventStatus } from '../lib/format'
import Poster from './Poster'

export default function EventCard({ event }) {
  const status = getEventStatus(event.start_date, event.end_date)
  return (
    <Link to={`/events/${event.id}`} className="card event-card">
      <div className="poster-wrap">
        <Poster src={event.image_url} title={event.title} category={event.category} />
        <span className={`chip chip-status chip-${status.key}`}>{status.label}</span>
        {event.is_free && <span className="chip chip-free">무료</span>}
      </div>
      <div className="event-body">
        <p className="event-meta">
          {event.category} · {event.district}
        </p>
        <h3 className="event-title">{event.title}</h3>
        <p className="event-date">{formatPeriod(event.start_date, event.end_date)}</p>
        <p className="event-place">{event.place || '장소 정보 없음'}</p>
      </div>
    </Link>
  )
}
