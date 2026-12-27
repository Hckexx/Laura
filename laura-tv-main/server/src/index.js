// LauraTV watch-together server v2. Everything lives in memory: no database, nothing is stored.
// Rooms, chat and playback vanish when the room closes or the server restarts.
import { createServer } from 'node:http'
import { randomUUID, randomBytes } from 'node:crypto'
import { Server } from 'socket.io'

const PORT = Number(process.env.PORT) || 3001
const CORS_ORIGIN = process.env.CORS_ORIGIN || '*'

const MAX_PARTICIPANTS = 8
const CALL_MAX = 4
const CHAT_MAX_LEN = 500
const CHAT_HISTORY = 100
const SYNC_INTERVAL_MS = 5000
const DRIFT_TOLERANCE_S = 2.5
const PARTICIPANT_GRACE_MS = 90_000 // a dropped connection keeps its seat this long
const EMPTY_ROOM_TTL_MS = 3 * 60_000 // a room nobody is connected to stays alive this long
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
const DEFAULT_PROVIDER = 'embedmaster' // Apollo: the most reliable server for watch together
// Apollo takes direct commands; Selene (bingeapi) and Nyx (cinesrc) are driven through the page's video element.
const ROOM_PROVIDERS = new Set(['embedmaster', 'bingeapi', 'cinesrc'])
const roomProvider = (id) => (ROOM_PROVIDERS.has(id) ? id : DEFAULT_PROVIDER)

const iceServers = [{ urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun1.l.google.com:19302' }]
if (process.env.TURN_URLS) {
  iceServers.push({ urls: process.env.TURN_URLS.split(','), username: process.env.TURN_USERNAME, credential: process.env.TURN_CREDENTIAL })
}

/** @type {Map<string, any>} */ const rooms = new Map() // by upper-case code
/** @type {Map<string, string>} */ const slugs = new Map() // slug -> code
let started = Date.now()

const http = createServer((req, res) => {
  const url = (req.url || '').split('?')[0]
  res.setHeader('Access-Control-Allow-Origin', '*')
  if (url === '/health' || url === '/' || url === '/api/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' })
    return res.end(JSON.stringify({ ok: true, service: 'laura-cowatch', features: ['reactions', 'ready', 'room-exists'], rooms: rooms.size, uptime: Math.round((Date.now() - started) / 1000) }))
  }
  // Lets the apps check whether a room still exists (to hide a stale "Rejoin" banner).
  const m = url.match(/^\/api\/room\/([^/]{1,40})$/)
  if (m) {
    res.writeHead(200, { 'Content-Type': 'application/json' })
    return res.end(JSON.stringify({ exists: !!findRoom(decodeURIComponent(m[1])) }))
  }
  res.writeHead(404); res.end()
})

const io = new Server(http, {
  cors: { origin: CORS_ORIGIN === '*' ? '*' : CORS_ORIGIN.split(',') },
  pingInterval: 20_000,
  pingTimeout: 30_000,
  maxHttpBufferSize: 1e6,
})

const ok = (extra = {}) => ({ ok: true, ...extra })
const fail = (code, message) => ({ ok: false, error: { code, message } })
const reply = (cb, value) => { if (typeof cb === 'function') { try { cb(value) } catch { /* ignore */ } } }

function newCode() {
  for (let i = 0; i < 20; i++) {
    const b = randomBytes(6)
    const code = Array.from(b, (x) => ALPHABET[x % ALPHABET.length]).join('')
    if (!rooms.has(code)) return code
  }
  return randomUUID().slice(0, 6).toUpperCase()
}

const clean = (s, max) => String(s ?? '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, max)
const nameOf = (s) => clean(s, 24) || 'Guest'

function findRoom(locator) {
  const key = clean(locator, 40).replace(/^.*\//, '')
  if (!key) return null
  return rooms.get(key.toUpperCase()) || rooms.get(slugs.get(key.toLowerCase()) || '') || null
}

function currentTime(room) {
  const p = room.playback
  return p.playing ? p.currentTime + (Date.now() - p.updatedAt) / 1000 : p.currentTime
}

const pub = (p) => ({ id: p.id, name: p.name, joinedAt: p.joinedAt, connected: p.connected, call: p.call, ready: !!p.ready })
const snapshot = (room) => ({
  code: room.code,
  shareSlug: room.slug,
  createdAt: room.createdAt,
  hostId: room.hostId,
  participants: [...room.participants.values()].map(pub),
  maxParticipants: MAX_PARTICIPANTS,
  media: room.media,
  playback: { ...room.playback, currentTime: currentTime(room), updatedAt: Date.now() },
  messages: room.messages,
  chatMaxMessageLength: CHAT_MAX_LEN,
  syncIntervalMs: SYNC_INTERVAL_MS,
  driftToleranceSeconds: DRIFT_TOLERANCE_S,
  callConfig: { maxParticipants: CALL_MAX, iceServers },
})

function cleanMedia(m) {
  if (!m || (m.type !== 'movie' && m.type !== 'tv')) return null
  const id = Number(m.id)
  if (!Number.isInteger(id) || id <= 0) return null
  const media = { type: m.type, id, providerId: roomProvider(m.providerId) }
  if (m.type === 'tv') {
    media.season = Math.max(0, Math.floor(Number(m.season) || 1))
    media.episode = Math.max(1, Math.floor(Number(m.episode) || 1))
  }
  return media
}

function makeRoom({ slug } = {}) {
  const room = {
    code: newCode(), slug: slug || null, createdAt: Date.now(), hostId: '', participants: new Map(),
    media: null, playback: { playing: false, currentTime: 0, updatedAt: Date.now() }, messages: [],
    emptyTimer: null, syncTimer: null,
  }
  rooms.set(room.code, room)
  if (slug) slugs.set(slug, room.code)
  room.syncTimer = setInterval(() => {
    if (room.media && room.playback.playing) io.to(room.code).emit('playback:sync', { playing: true, currentTime: currentTime(room), updatedAt: Date.now() })
  }, SYNC_INTERVAL_MS)
  return room
}

function destroyRoom(room, reason) {
  if (!rooms.has(room.code)) return
  if (reason) io.to(room.code).emit('room:closed', { reason })
  clearInterval(room.syncTimer); clearTimeout(room.emptyTimer)
  for (const p of room.participants.values()) clearTimeout(p.graceTimer)
  rooms.delete(room.code)
  if (room.slug) slugs.delete(room.slug)
  io.in(room.code).socketsLeave(room.code)
}

function checkEmpty(room) {
  clearTimeout(room.emptyTimer)
  if (room.participants.size === 0) return destroyRoom(room)
  const anyoneConnected = [...room.participants.values()].some((p) => p.connected)
  if (!anyoneConnected) room.emptyTimer = setTimeout(() => destroyRoom(room, 'The room was closed because nobody was in it.'), EMPTY_ROOM_TTL_MS)
}

function removeParticipant(room, p, notifyLeft = true) {
  clearTimeout(p.graceTimer)
  room.participants.delete(p.id)
  if (notifyLeft) io.to(room.code).emit('participant:left', { participantId: p.id })
  if (room.hostId === p.id) {
    const next = [...room.participants.values()].find((x) => x.connected) || [...room.participants.values()][0]
    if (next) { room.hostId = next.id; io.to(room.code).emit('room:state', snapshot(room)) }
  }
  checkEmpty(room)
}

function attach(room, p, socket) {
  clearTimeout(p.graceTimer); clearTimeout(room.emptyTimer)
  // a newer connection replaces an older one for the same person
  if (p.socketId && p.socketId !== socket.id) {
    const old = io.sockets.sockets.get(p.socketId)
    if (old) { old.data.roomCode = null; old.data.participantId = null; old.leave(room.code) }
  }
  p.socketId = socket.id; p.connected = true
  socket.data.roomCode = room.code; socket.data.participantId = p.id
  socket.join(room.code)
}

function ctx(socket) {
  const room = rooms.get(socket.data.roomCode)
  const p = room?.participants.get(socket.data.participantId)
  return room && p ? { room, p } : null
}
const notIn = () => fail('NOT_IN_ROOM', 'You are not in a cowatch room.')
const notHost = () => fail('NOT_HOST', 'Only the host controls playback and titles.')

function newParticipant(name) {
  return { id: randomUUID(), token: randomBytes(24).toString('hex'), name: nameOf(name), joinedAt: Date.now(), connected: true, socketId: '', graceTimer: null, call: { joined: false, microphoneEnabled: false, cameraEnabled: false }, chatTimes: [], reactTimes: [], ready: false }
}

io.on('connection', (socket) => {
  socket.data.roomCode = null
  socket.data.participantId = null

  socket.on('room:create', (payload, cb) => {
    try {
      const slugRaw = clean(payload?.customSlug, 24).toLowerCase()
      if (slugRaw && (!/^[a-z0-9-]{3,24}$/.test(slugRaw) || slugs.has(slugRaw) || rooms.has(slugRaw.toUpperCase()))) {
        return reply(cb, fail('SLUG_TAKEN', 'That custom link is invalid or already taken.'))
      }
      const room = makeRoom({ slug: slugRaw || undefined })
      const p = newParticipant(payload?.displayName)
      room.participants.set(p.id, p); room.hostId = p.id
      const media = cleanMedia(payload?.initialMedia)
      if (media) room.media = media
      attach(room, p, socket)
      reply(cb, ok({ room: snapshot(room), participantId: p.id, reconnectToken: p.token }))
    } catch { reply(cb, fail('SERVER_ERROR', 'Could not create the room.')) }
  })

  socket.on('room:join', (payload, cb) => {
    try {
      const room = findRoom(payload?.roomCode)
      if (!room) return reply(cb, fail('ROOM_NOT_FOUND', 'Room not found. It may have ended, ask the host for a fresh code.'))
      let p = payload?.reconnectToken ? [...room.participants.values()].find((x) => x.token === payload.reconnectToken) : null
      if (!p) {
        if (room.participants.size >= MAX_PARTICIPANTS) return reply(cb, fail('ROOM_FULL', 'This room is full.'))
        p = newParticipant(payload?.displayName)
        room.participants.set(p.id, p)
      } else if (payload?.displayName) p.name = nameOf(payload.displayName)
      attach(room, p, socket)
      io.to(room.code).emit('participant:joined', pub(p))
      // Players take a while to load, so re-send the room clock to the newcomer a few times.
      for (const delay of [3000, 8000, 15000]) {
        setTimeout(() => {
          if (!room.media || !rooms.has(room.code) || !p.connected || p.socketId !== socket.id) return
          socket.emit('playback:sync', { playing: room.playback.playing, currentTime: currentTime(room), updatedAt: Date.now() })
        }, delay)
      }
      reply(cb, ok({ room: snapshot(room), participantId: p.id, reconnectToken: p.token }))
    } catch { reply(cb, fail('SERVER_ERROR', 'Could not join the room.')) }
  })

  socket.on('room:leave', (_payload, cb) => {
    const c = ctx(socket)
    if (c) { socket.leave(c.room.code); socket.data.roomCode = null; socket.data.participantId = null; removeParticipant(c.room, c.p) }
    reply(cb, ok())
  })

  // Only the host can end the room; everyone in it is told and removed.
  socket.on('room:close', (_payload, cb) => {
    const c = ctx(socket); if (!c) return reply(cb, notIn())
    if (c.room.hostId !== c.p.id) return reply(cb, notHost())
    reply(cb, ok())
    destroyRoom(c.room, 'The host ended the room.')
  })

  const playback = (action) => (payload, cb) => {
    const c = ctx(socket); if (!c) return reply(cb, notIn())
    const { room, p } = c
    if (room.hostId !== p.id) return reply(cb, notHost())
    if (!room.media) return reply(cb, fail('NO_MEDIA', 'Pick a title first.'))
    const pb = room.playback
    const now = Date.now()
    // Trust the position the actor's player really reported; fall back to the room clock.
    const reported = Number(payload?.currentTime)
    const at = action === 'seek'
      ? Math.max(0, Number.isFinite(reported) ? reported : 0)
      : Number.isFinite(reported) && reported >= 0 ? reported : currentTime(room)
    room.playback = {
      playing: action === 'seek' ? pb.playing : action === 'play',
      currentTime: at, updatedAt: now, action,
      actionId: clean(payload?.actionId, 80) || `srv-${now}`, actorId: p.id,
    }
    io.to(room.code).emit('playback:state', room.playback)
    reply(cb, ok())
  }
  socket.on('playback:play', playback('play'))
  socket.on('playback:pause', playback('pause'))
  socket.on('playback:seek', playback('seek'))

  // The host reports where its player really is; this keeps the room's clock honest.
  socket.on('playback:timeline', (payload, cb) => {
    const c = ctx(socket); if (!c) return reply(cb, notIn())
    const t = Number(payload?.currentTime)
    if (Number.isFinite(t) && t >= 0 && c.room.media && c.room.hostId === c.p.id && typeof payload?.playing === 'boolean' && payload.playing === c.room.playback.playing) {
      c.room.playback = { ...c.room.playback, currentTime: t, updatedAt: Date.now() }
    }
    reply(cb, ok())
  })

  socket.on('media:change', (payload, cb) => {
    const c = ctx(socket); if (!c) return reply(cb, notIn())
    if (c.room.hostId !== c.p.id) return reply(cb, notHost())
    const media = cleanMedia(payload?.media)
    if (!media) return reply(cb, fail('BAD_MEDIA', 'That title cannot be played.'))
    c.room.media = media
    for (const q of c.room.participants.values()) q.ready = false
    io.to(c.room.code).emit('room:state', snapshot(c.room))
    c.room.playback = { playing: false, currentTime: 0, updatedAt: Date.now(), action: 'seek', actionId: `media-${Date.now()}`, actorId: c.p.id }
    io.to(c.room.code).emit('media:change', media)
    io.to(c.room.code).emit('playback:state', c.room.playback)
    reply(cb, ok())
  })

  // The host can switch the room's server; the position is kept and everyone reloads on the new one.
  socket.on('provider:change', (payload, cb) => {
    const c = ctx(socket); if (!c) return reply(cb, notIn())
    if (c.room.hostId !== c.p.id) return reply(cb, notHost())
    if (!c.room.media) return reply(cb, fail('NO_MEDIA', 'Pick a title first.'))
    const providerId = roomProvider(payload?.providerId)
    if (providerId === c.room.media.providerId) return reply(cb, ok())
    const at = currentTime(c.room)
    c.room.media = { ...c.room.media, providerId }
    c.room.playback = { playing: false, currentTime: at, updatedAt: Date.now(), action: 'seek', actionId: `provider-${Date.now()}`, actorId: c.p.id }
    io.to(c.room.code).emit('media:change', c.room.media)
    io.to(c.room.code).emit('playback:state', c.room.playback)
    reply(cb, ok())
  })

  socket.on('chat:send', (payload, cb) => {
    const c = ctx(socket); if (!c) return reply(cb, notIn())
    const text = clean(payload?.text, CHAT_MAX_LEN)
    if (!text) return reply(cb, fail('EMPTY', 'Message is empty.'))
    const now = Date.now()
    c.p.chatTimes = c.p.chatTimes.filter((t) => now - t < 4000)
    if (c.p.chatTimes.length >= 6) return reply(cb, fail('RATE_LIMIT', 'Slow down a little.'))
    c.p.chatTimes.push(now)
    const msg = { id: randomUUID(), senderId: c.p.id, senderName: c.p.name, text, timestamp: now }
    c.room.messages.push(msg)
    if (c.room.messages.length > CHAT_HISTORY) c.room.messages.shift()
    io.to(c.room.code).emit('chat:message', msg)
    reply(cb, ok({ message: msg }))
  })

  const REACTIONS = new Set(['😂', '😮', '😢', '❤️', '🔥', '👏'])
  socket.on('reaction:send', (payload, cb) => {
    const c = ctx(socket); if (!c) return reply(cb, notIn())
    const emoji = typeof payload?.emoji === 'string' ? payload.emoji : ''
    if (!REACTIONS.has(emoji)) return reply(cb, fail('BAD_REACTION', 'Unknown reaction.'))
    const now = Date.now()
    c.p.reactTimes = c.p.reactTimes.filter((t) => now - t < 3000)
    if (c.p.reactTimes.length >= 5) return reply(cb, fail('RATE_LIMIT', 'Slow down a little.'))
    c.p.reactTimes.push(now)
    io.to(c.room.code).emit('reaction', { id: randomUUID(), senderId: c.p.id, senderName: c.p.name, emoji, timestamp: now })
    reply(cb, ok())
  })

  socket.on('ready:set', (payload, cb) => {
    const c = ctx(socket); if (!c) return reply(cb, notIn())
    c.p.ready = !!payload?.ready
    io.to(c.room.code).emit('participant:joined', pub(c.p))
    reply(cb, ok())
  })

  socket.on('call:state', (payload, cb) => {
    const c = ctx(socket); if (!c) return reply(cb, notIn())
    const mic = !!payload?.microphoneEnabled, cam = !!payload?.cameraEnabled
    c.p.call = { joined: mic || cam, microphoneEnabled: mic, cameraEnabled: cam }
    io.to(c.room.code).emit('participant:joined', pub(c.p))
    reply(cb, ok())
  })

  socket.on('participant:kick', (payload, cb) => {
    const c = ctx(socket); if (!c) return reply(cb, notIn())
    if (c.room.hostId !== c.p.id) return reply(cb, fail('NOT_HOST', 'Only the host can do that.'))
    const target = c.room.participants.get(String(payload?.participantId))
    if (!target || target.id === c.p.id) return reply(cb, fail('NOT_FOUND', 'That person is not in the room.'))
    const ts = io.sockets.sockets.get(target.socketId)
    if (ts) { ts.emit('participant:kicked', { reason: 'You were removed by the host.' }); ts.leave(c.room.code); ts.data.roomCode = null; ts.data.participantId = null }
    removeParticipant(c.room, target)
    reply(cb, ok())
  })

  socket.on('room:transfer-host', (payload, cb) => {
    const c = ctx(socket); if (!c) return reply(cb, notIn())
    if (c.room.hostId !== c.p.id) return reply(cb, fail('NOT_HOST', 'Only the host can do that.'))
    const target = c.room.participants.get(String(payload?.participantId))
    if (!target) return reply(cb, fail('NOT_FOUND', 'That person is not in the room.'))
    c.room.hostId = target.id
    io.to(c.room.code).emit('room:state', snapshot(c.room))
    reply(cb, ok({ hostId: target.id }))
  })

  const relay = (event, key) => (payload, cb) => {
    const c = ctx(socket); if (!c) return reply(cb, notIn())
    const target = c.room.participants.get(String(payload?.targetParticipantId))
    const ts = target && io.sockets.sockets.get(target.socketId)
    if (!ts) return reply(cb, fail('NOT_FOUND', 'That person is not connected.'))
    ts.emit(event, { fromParticipantId: c.p.id, [key]: payload[key] })
    reply(cb, ok())
  }
  socket.on('webrtc:offer', relay('webrtc:offer', 'description'))
  socket.on('webrtc:answer', relay('webrtc:answer', 'description'))
  socket.on('webrtc:ice-candidate', relay('webrtc:ice-candidate', 'candidate'))

  socket.on('disconnect', () => {
    const c = ctx(socket)
    if (!c || c.p.socketId !== socket.id) return
    c.p.connected = false
    c.p.call = { joined: false, microphoneEnabled: false, cameraEnabled: false }
    io.to(c.room.code).emit('participant:joined', pub(c.p))
    clearTimeout(c.p.graceTimer)
    c.p.graceTimer = setTimeout(() => { if (!c.p.connected) removeParticipant(c.room, c.p) }, PARTICIPANT_GRACE_MS)
    checkEmpty(c.room)
  })
})

http.listen(PORT, '0.0.0.0', () => console.log(`LauraTV cowatch v2 listening on ${PORT} (in-memory, nothing stored)`))
process.on('SIGTERM', () => { io.close(() => process.exit(0)); setTimeout(() => process.exit(0), 3000) })
