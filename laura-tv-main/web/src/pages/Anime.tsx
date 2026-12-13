import Hero, { HeroSkeleton } from '../components/Hero'
import Row from '../components/Row'
import { ErrorState } from '../components/States'
import { useAnimeHome } from '../lib/queries'
import { useTitle } from '../lib/hooks'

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
            <Row title="Coming soon" cards={data?.upcoming} loading={isLoading} />
          </>
        )}
      </div>
    </div>
  )
}
