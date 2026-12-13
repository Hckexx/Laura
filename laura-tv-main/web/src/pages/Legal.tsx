import { Link, Navigate, useParams } from 'react-router-dom'
import { legalDocs, LEGAL_UPDATED } from '../lib/legal'
import { CONTACT_EMAIL } from '../lib/about'
import { useTitle } from '../lib/hooks'
import Icon from '../components/Icon'

export default function Legal() {
  const { doc } = useParams()
  const current = legalDocs.find((d) => d.slug === doc)
  useTitle(current?.title)
  if (!current) return <Navigate to="/legal/copyright" replace />

  return (
    <div className="mx-auto grid max-w-[1100px] gap-10 px-4 py-10 sm:px-6 md:grid-cols-[230px_1fr] md:py-14">
      <aside className="md:sticky md:top-24 md:self-start">
        <p className="mb-3 text-sm font-medium text-faint">Legal</p>
        <nav className="no-scrollbar flex gap-2 overflow-x-auto md:flex-col md:gap-1">
          {legalDocs.map((d) => (
            <Link key={d.slug} to={`/legal/${d.slug}`}
              className={`shrink-0 rounded-xl px-4 py-2.5 text-[14.5px] font-medium transition ${d.slug === current.slug ? 'bg-accent/15 text-accent ring-1 ring-accent/40' : 'text-muted hover:bg-white/5 hover:text-ink'}`}>
              {d.title}
            </Link>
          ))}
        </nav>
      </aside>

      <article>
        <h1 className="font-display text-[36px] font-extrabold leading-tight sm:text-5xl">{current.title}</h1>
        <p className="mt-3 max-w-xl text-[16px] leading-relaxed text-muted">{current.summary}</p>
        <p className="mt-2 text-[13px] text-faint">Last updated {LEGAL_UPDATED}</p>

        <div className="mt-10 space-y-9">
          {current.sections.map((s) => (
            <section key={s.h}>
              <h2 className="text-[19px] font-bold">{s.h}</h2>
              <div className="mt-3 space-y-3.5">
                {s.p.map((t, i) => <p key={i} className="max-w-[68ch] text-[15.5px] leading-[1.75] text-ink/75">{t}</p>)}
              </div>
            </section>
          ))}
        </div>

        <div className="mt-12 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-line bg-surface/60 p-6">
          <div>
            <p className="font-semibold">Questions or a notice to send?</p>
            <p className="mt-1 text-sm text-muted">Write to us and we will reply as soon as we can.</p>
          </div>
          <a href={`mailto:${CONTACT_EMAIL}`} className="btn btn-primary"><Icon name="mail" size={17} /> {CONTACT_EMAIL}</a>
        </div>
      </article>
    </div>
  )
}
