import { lazy, Suspense } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import ErrorBoundary from './components/ErrorBoundary'
import { PageLoader } from './components/States'
import Home from './pages/Home'
import Landing from './pages/Landing'
import ToastHost from './components/ToastHost'
import WhatsNew from './components/WhatsNew'
import { useEffect } from 'react'
import { applyTheme, useThemeSettings } from './lib/theme'

const New = lazy(() => import('./pages/New'))
const Top = lazy(() => import('./pages/Top'))
const Download = lazy(() => import('./pages/Download'))
const Browse = lazy(() => import('./pages/Browse'))
const Explore = lazy(() => import('./pages/Explore'))
const Category = lazy(() => import('./pages/Category'))
const Anime = lazy(() => import('./pages/Anime'))
const Details = lazy(() => import('./pages/Details'))
const AnimeDetails = lazy(() => import('./pages/AnimeDetails'))
const Watch = lazy(() => import('./pages/Watch'))
const Search = lazy(() => import('./pages/Search'))
const Library = lazy(() => import('./pages/Library'))
const Rooms = lazy(() => import('./pages/Rooms'))
const Room = lazy(() => import('./pages/Room'))
const Legal = lazy(() => import('./pages/Legal'))
const Profile = lazy(() => import('./pages/Profile'))
const NotFound = lazy(() => import('./pages/NotFound'))

export default function App() {
  const theme = useThemeSettings()
  useEffect(() => { applyTheme(theme) }, [theme])
  return (
    <BrowserRouter>
      <ErrorBoundary>
        <Suspense fallback={<PageLoader />}>
          <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/download" element={<Download />} />
            <Route element={<Layout />}>
              <Route path="/home" element={<Home />} />
              <Route path="/movies" element={<Browse kind="movie" />} />
              <Route path="/tv" element={<Browse kind="tv" />} />
              <Route path="/explore" element={<Explore />} />
              <Route path="/new" element={<New />} />
              <Route path="/top" element={<Top />} />
              <Route path="/explore/:slug" element={<Category />} />
              <Route path="/anime" element={<Anime />} />
              <Route path="/movie/:id" element={<Details kind="movie" />} />
              <Route path="/tv/:id" element={<Details kind="tv" />} />
              <Route path="/anime/:id" element={<AnimeDetails />} />
              <Route path="/watch/:type/:id" element={<Watch />} />
              <Route path="/search" element={<Search />} />
              <Route path="/library" element={<Library />} />
              <Route path="/rooms" element={<Rooms />} />
              <Route path="/room/:code" element={<Room />} />
              <Route path="/profile" element={<Profile />} />
              <Route path="/legal/:doc?" element={<Legal />} />
              <Route path="*" element={<NotFound />} />
            </Route>
          </Routes>
        </Suspense>
      </ErrorBoundary>
      <ToastHost />
      <WhatsNew />
    </BrowserRouter>
  )
}
