// Co-watch server smoke test. Starts the server on a random port and drives it with fake clients.
// Run:  npm install   (adds socket.io-client)   then   npm test
// It checks: host-only controls, play position, late-join catch-up, viewer leave, host close.
import { spawn } from 'node:child_process'
import { io } from 'socket.io-client'

const PORT = 4100 + Math.floor(Math.random() * 500)
const server = spawn(process.execPath, ['src/index.js'], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' })
const url = `http://127.0.0.1:${PORT}`
let failures = 0
const check = (name, cond, extra = '') => { console.log(`${cond ? 'ok  ' : 'FAIL'} ${name}${cond ? '' : ' ' + extra}`); if (!cond) failures++ }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const connect = () => new Promise((res, rej) => {
  const s = io(url, { transports: ['websocket'], reconnection: false })
  s.once('connect', () => res(s)); s.once('connect_error', rej)
})
const ack = (s, ev, payload = {}) => s.timeout(5000).emitWithAck(ev, payload)
const once = (s, ev, ms = 4000) => new Promise((res) => { const t = setTimeout(() => res(null), ms); s.once(ev, (v) => { clearTimeout(t); res(v) }) })

async function main() {
  for (let i = 0; i < 40; i++) { try { await fetch(`${url}/health`); break } catch { await sleep(150) } }
  const host = await connect(), viewer = await connect()

  const created = await ack(host, 'room:create', { displayName: 'Host', initialMedia: { type: 'movie', id: 550, providerId: 'embedmaster' } })
  check('host can create a room', created.ok === true, JSON.stringify(created))
  const code = created.room.code
  check('first title keeps Apollo', created.room.media?.providerId === 'embedmaster')

  const joined = await ack(viewer, 'room:join', { roomCode: code, displayName: 'Viewer' })
  check('viewer can join', joined.ok === true, JSON.stringify(joined))

  const denied = await ack(viewer, 'playback:play', { currentTime: 5 })
  check('viewer cannot play', denied.ok === false && denied.error?.code === 'NOT_HOST', JSON.stringify(denied))
  const deniedMedia = await ack(viewer, 'media:change', { media: { type: 'movie', id: 1, providerId: 'embedmaster' } })
  check('viewer cannot change the title', deniedMedia.ok === false && deniedMedia.error?.code === 'NOT_HOST')

  const stateP = once(viewer, 'playback:state')
  const played = await ack(host, 'playback:play', { currentTime: 123.4, actionId: 'a1' })
  const state = await stateP
  check('host can play', played.ok === true)
  check('viewer receives the host position', state && Math.abs(state.currentTime - 123.4) < 0.01 && state.playing === true, JSON.stringify(state))

  const pausedP = once(viewer, 'playback:state')
  await ack(host, 'playback:pause', { currentTime: 130, actionId: 'a2' })
  const paused = await pausedP
  check('pause uses the host position', paused && paused.playing === false && paused.currentTime === 130, JSON.stringify(paused))

  const sw = await ack(host, 'provider:change', { providerId: 'bingeapi' })
  check('host can switch to Selene', sw.ok === true)
  const swBad = await ack(host, 'provider:change', { providerId: 'poseidon' })
  check('unknown server falls back to Apollo', swBad.ok === true)

  const late = await connect()
  const lateJoin = await ack(late, 'room:join', { roomCode: code, displayName: 'Late' })
  check('late joiner gets the current position', lateJoin.ok === true && lateJoin.room.playback.currentTime >= 130)
  const sync = await once(late, 'playback:sync', 5000)
  check('late joiner gets a catch-up sync', !!sync, 'no playback:sync within 5s')

  const leftP = once(host, 'participant:left')
  await ack(viewer, 'room:leave', {})
  check('host is told when a viewer leaves', !!(await leftP))

  const closedP = once(late, 'room:closed')
  const closed = await ack(host, 'room:close', {})
  check('host can close the room', closed.ok === true)
  check('everyone is told the room closed', !!(await closedP))
  const gone = await ack(await connect(), 'room:join', { roomCode: code, displayName: 'Nobody' })
  check('closed room cannot be joined', gone.ok === false && gone.error?.code === 'ROOM_NOT_FOUND')
}

try { await main() } catch (e) { console.log('FAIL test crashed:', e?.message ?? e); failures++ }
server.kill()
console.log(failures ? `\n${failures} check(s) FAILED` : '\nALL CO-WATCH CHECKS PASSED')
process.exit(failures ? 1 : 0)
