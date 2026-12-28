import Hero, { HeroSkeleton } from '../components/Hero'
import Row from '../components/Row'
import { ErrorState } from '../components/States'
import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import Tabs from '../components/Tabs'
import { Grid } from '../components/Row'
import { animeToCard, fetchAnimeSchedule } from '../lib/api'
import { useAnimeHome } from '../lib/queries'
import { useTitle } from '../lib/hooks'

const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday']
const dayTabs = days.map((d) => ({ id: d, label: d[0].toUpperCase() + d.slice(1, 3) }))

function Schedule() {
  const today = days[(new Date().getDay() + 6) % 7]
  const [day, setDay] = useState(today)
  const q = useQuery({ queryKey: ['anime-schedule', day], queryFn: async () => (await fetchAnimeSchedule(day)).map(animeToCard), staleTime: 30 * 60_000 })
  return (
    <section>
      <h2 className="font-display text-xl font-bold sm:text-2xl">Weekly schedule</h2>
      <p className="mt-1 text-sm text-muted">What airs on which day{day === today ? ' (today)' : ''}.</p>
      <div className="mt-4"><Tabs tabs={dayTabs} value={day} onChange={setDay} /></div>
      <div className="mt-6">
        {q.isError ? <ErrorState onRetry={() => q.refetch()} title="Schedule did not load" /> : <Grid cards={q.data} loading={q.isLoading} />}
      </div>
    </section>
  )
}

export default function Anime() {
  useTitle('Anime')
  const { data, isLoading, isError, refetch } = useAnimeHome()
  const hero = (data?.airing ?? []).filter((c) => c.backdrop).slice(0, 6)
  return (
    <div>
      {isLoading ? <HeroSkeleton /> : hero.length ? <Hero cards={hero} /> : null}
      <div className="relative z-10 mx-auto -mt-6 max-w-[1400px] space-y-12 px-4 pb-6 sm:-mt-10 sm:px-6">
        {isError ? <ErrorState onRetry={() => refetch()} title="Anime did not load" /> : (
          <>
            <Row title="Airing now" cards={data?.airing} loading={isLoading} />
            <Row title="This season" cards={data?.season} loading={isLoading} />
            <Row title="Top ranked" cards={data?.top} loading={isLoading} />
            <Row title="Most popular" cards={data?.popular} loading={isLoading} />
            <Schedule />
            <Row title="Coming soon" cards={data?.upcoming} loading={isLoading} />
          </>
        )}
      </div>
    </div>
  )
}
