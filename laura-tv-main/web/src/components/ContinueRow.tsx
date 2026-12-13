import { Link } from 'react-router-dom'
import { clearHistory, removeHistory, useHistory, markWatched, isFinished, type HistoryRecord } from '../lib/library'
import { img, watchPath } from '../lib/api'
import { PosterImage } from './Poster'
import { SectionHeader } from './Row'
import Icon from './Icon'
import { formatClock } from '../lib/format'

function posterOf(r: HistoryRecord) {
  return r.poster ? (r.poster.startsWith('http') ? r.poster : img(r.poster, 'w342')) : null
}

export default function ContinueRow() {
  const history = useHistory()
  if (history.length === 0) return null

  return (
    <section>
      <SectionHeader title="Continue watching"
        action={<button onClick={() => { if (confirm('Clear your watch history?')) clearHistory() }} className="text-sm text-muted transition hover:text-accent">Clear</button>} />
      <div className="no-scrollbar -mx-4 flex gap-3.5 overflow-x-auto px-4 pb-1 sm:-mx-6 sm:px-6 lg:mx-0 lg:px-0">
        {history.map((r) => {
          const progress = r.durationSeconds && r.positionSeconds ? Math.max(0, Math.min(1, r.positionSeconds / r.durationSeconds)) : 0
          const finished = isFinished(r)
          const label = r.mediaType === 'movie' ? 'Movie' : `${r.mediaType === 'tv' ? `S${r.season ?? 1} · ` : ''}E${r.episode ?? 1}`
          return (
            <div key={`${r.mediaType}-${r.mediaId}`} className="group relative w-[240px] shrink-0 sm:w-[270px]">
              <Link to={watchPath(r.mediaType, r.mediaId, r.season, r.episode)} className="block rounded-xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent" title={`Continue ${r.title}`}>
                <div className="relative aspect-video overflow-hidden rounded-xl bg-surface ring-1 ring-line transition group-hover:ring-accent/50 group-focus-visible:ring-accent/70">
                  <PosterImage src={posterOf(r)} alt={r.title} className="h-full w-full object-top" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent" />
                  <span className="absolute left-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-accent text-accent-ink opacity-90 shadow-lg transition group-hover:scale-105">
                    <Icon name="play" size={15} fill />
                  </span>
                  <div className="absolute inset-x-0 bottom-0 px-3 pb-2.5">
                    <p className="line-clamp-1 text-sm font-medium">{r.title}</p>
                    <p className="text-xs text-ink/70">
                      {label}{r.positionSeconds && !finished ? ` · ${formatClock(r.positionSeconds)}${r.durationSeconds ? ` / ${formatClock(r.durationSeconds)}` : ''}` : ''}
                      {finished ? ' · Finished' : ''}
                    </p>
                  </div>
                  {progress > 0 ? (
                    <div className="absolute inset-x-0 bottom-0 h-1 bg-black/60" role="progressbar" aria-label={`${r.title} watched progress`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress * 100)}><div className="h-full bg-accent transition-[width] duration-300" style={{ width: `${progress * 100}%` }} /></div>
                  ) : null}
                </div>
              </Link>
              <div className="absolute right-2 top-2 flex gap-1.5 opacity-0 transition focus-within:opacity-100 group-hover:opacity-100 max-sm:opacity-100">
                {finished || r.mediaType === 'mal' ? (
                  <button onClick={() => markWatched(r)} title={r.mediaType === 'mal' ? 'Mark watched, go to next episode' : 'Mark as watched'} aria-label="Mark as watched"
                    className="flex h-8 w-8 items-center justify-center rounded-full bg-black/70 text-ink backdrop-blur hover:text-accent"><Icon name="check" size={15} /></button>
                ) : null}
                <button onClick={() => removeHistory(r.mediaType, r.mediaId)} title="Remove" aria-label="Remove from continue watching"
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-black/70 text-ink backdrop-blur hover:text-danger"><Icon name="x" size={15} /></button>
              </div>
            </div>
          )
        })}
      </div>
    </section>
  )
}
