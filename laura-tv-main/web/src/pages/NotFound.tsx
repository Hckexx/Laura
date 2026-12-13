import { Link } from 'react-router-dom'
import { Empty, btn } from '../components/States'
import { useTitle } from '../lib/hooks'

export default function NotFound() {
  useTitle('Not found')
  return (
    <Empty icon="search" title="Page not found" text="That page does not exist or has moved.">
      <Link to="/home" className={btn()}>Back to LauraTV</Link>
    </Empty>
  )
}
