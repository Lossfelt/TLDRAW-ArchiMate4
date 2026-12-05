// Planlegger rutene for alle relasjoner på en side: sidevalg, fordeling langs siden,
// og ruting rundt elementer. Ren logikk; main.js skriver resultatet til shapene.
import { center } from './geometry.js'
import { straightRoute, orthogonalRoute, simplify } from './route.js'
import { gridRoute, usedSegments } from './router.js'
import { routeThrough } from './manualRoute.js'

export const MARGIN = 14
const MIN_PORT_GAP = 10
const CORNER = 6
const OPPOSITE = { e: 'w', w: 'e', n: 's', s: 'n' }
const DIR = { e: { x: 1, y: 0 }, w: { x: -1, y: 0 }, n: { x: 0, y: -1 }, s: { x: 0, y: 1 } }

const inflate = (b, m) => ({ x: b.x - m, y: b.y - m, w: b.w + 2 * m, h: b.h + 2 * m })
const overlaps = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h

/** Hvilke sider en automatisk relasjon går ut fra og inn på. */
export function chooseSides(a, b) {
	const ac = center(a)
	const bc = center(b)
	const gapX = Math.max(b.x - (a.x + a.w), a.x - (b.x + b.w))
	const gapY = Math.max(b.y - (a.y + a.h), a.y - (b.y + b.h))
	if (gapX >= gapY) return bc.x >= ac.x ? ['e', 'w'] : ['w', 'e']
	return bc.y >= ac.y ? ['s', 'n'] : ['n', 's']
}

/** Port nummer k av n, jevnt fordelt langs siden. */
export function portOn(box, side, k, n) {
	const t = (k + 1) / (n + 1)
	if (side === 'e') return { x: box.x + box.w, y: box.y + box.h * t }
	if (side === 'w') return { x: box.x, y: box.y + box.h * t }
	if (side === 'n') return { x: box.x + box.w * t, y: box.y }
	return { x: box.x + box.w * t, y: box.y + box.h }
}

const crossesBox = (p, q, o) => {
	const x1 = Math.min(p.x, q.x)
	const x2 = Math.max(p.x, q.x)
	const y1 = Math.min(p.y, q.y)
	const y2 = Math.max(p.y, q.y)
	return x1 < o.x + o.w && x2 > o.x && y1 < o.y + o.h && y2 > o.y
}

/**
 * Prøver å gjøre en automatisk relasjon helt rett når sidene vender mot hverandre:
 * enden med færrest relasjoner på sin side flyttes til den andres høyde (eller midt i
 * overlappet). Krever avstand til andre porter og fri sikt. Returnerer [pa, pb] eller null.
 */
function tryStraight(job, ports, ends, obstacles) {
	const { r, a, b, sa, sb } = job
	if (OPPOSITE[sa] !== sb) return null
	const along = sa === 'e' || sa === 'w' ? 'y' : 'x'
	const size = along === 'y' ? 'h' : 'w'
	const lo = Math.max(a[along], b[along]) + CORNER
	const hi = Math.min(a[along] + a[size], b[along] + b[size]) - CORNER
	if (hi < lo) return null
	const ka = `${r.id}|start`
	const kb = `${r.id}|end`
	const pa = ports.get(ka)
	const pb = ports.get(kb)
	const na = ends.get(`${sa}|${a.id}`).length
	const nb = ends.get(`${sb}|${b.id}`).length
	const preferred = nb > na ? [pb[along], pa[along]] : [pa[along], pb[along]]
	const candidates = [...preferred, (lo + hi) / 2].filter((v) => v >= lo && v <= hi)
	// Junctions har alle portene midt på siden, så avstandskravet gjelder ikke dem.
	const freeOnSide = (side, box, key, v) =>
		box.point ||
		ends.get(`${side}|${box.id}`).every((e) => {
			const k = `${e.relId}|${e.terminal}`
			return k === key || Math.abs(ports.get(k)[along] - v) >= MIN_PORT_GAP
		})
	const others = obstaclesFor(job, obstacles)
	for (const v of candidates) {
		const p = { ...pa, [along]: v }
		const q = { ...pb, [along]: v }
		if (!freeOnSide(sa, a, ka, v) || !freeOnSide(sb, b, kb, v)) continue
		if (others.some((o) => crossesBox(p, q, o))) continue
		ports.set(ka, p)
		ports.set(kb, q)
		return [p, q]
	}
	return null
}

// Hindringer for én relasjon: alle elementer unntatt endene og forfedrene deres
// (et nestet element ligger inni forelderen, så ruten må kunne gå gjennom den).
function obstaclesFor({ a, b }, obstacles) {
	const skip = new Set([a.id, b.id, ...(a.ancestors ?? []), ...(b.ancestors ?? [])])
	return obstacles.filter((o) => !skip.has(o.id))
}

function distributePorts(ends, byId) {
	const ports = new Map()
	for (const [key, list] of ends) {
		const sep = key.indexOf('|')
		const side = key.slice(0, sep)
		const box = byId.get(key.slice(sep + 1))
		const along = side === 'n' || side === 's' ? 'x' : 'y'
		list.sort((p, q) => center(p.other)[along] - center(q.other)[along] || (p.relId < q.relId ? -1 : 1))
		list.forEach((e, k) => ports.set(`${e.relId}|${e.terminal}`, box.point ? portOn(box, side, 0, 1) : portOn(box, side, k, list.length)))
	}
	return ports
}

/**
 * Billig oppdatering uten søk: ruten beholder formen og bare endene tilpasses elementene.
 * Brukes når automatisk ruting er av, og under dragning. Indre punkter i gjeldende rute
 * brukes som midlertidige knekkpunkter; manuelle waypoints går foran.
 * @param relations [{id, sourceId, targetId, route, waypoints, points}] points i sidekoordinater
 * @returns {Record<string, Array<{x,y}>>}
 */
export function followRoutes(elements, relations) {
	const byId = new Map(elements.map((e) => [e.id, e]))
	const out = {}
	for (const r of relations) {
		const a = byId.get(r.sourceId)
		const b = byId.get(r.targetId)
		if (!a || !b) continue
		const inner = (r.points ?? []).slice(1, -1)
		if (r.route === 'straight' || overlaps(a, b)) out[r.id] = straightRoute(a, b)
		else if (r.waypoints?.length) out[r.id] = routeThrough(a, b, r.waypoints)
		else if (inner.length) out[r.id] = routeThrough(a, b, inner)
		else out[r.id] = orthogonalRoute(a, b)
	}
	return out
}

/**
 * @param elements [{id, x, y, w, h, point?, ancestors?}] sidekoordinater; ancestors = id-er til foreldre
 * @param relations [{id, sourceId, targetId, route, waypoints}]
 * @returns {Record<string, Array<{x,y}>>} rute per relasjon, i sidekoordinater
 */
export function planRoutes(elements, relations) {
	const byId = new Map(elements.map((e) => [e.id, e]))
	const obstacles = elements.map((e) => ({ id: e.id, ...inflate(e, MARGIN) }))
	const out = {}
	const ends = new Map()
	const auto = []
	const addEnd = (side, box, end) => {
		const k = `${side}|${box.id}`
		if (!ends.has(k)) ends.set(k, [])
		ends.get(k).push(end)
	}

	for (const r of relations) {
		const a = byId.get(r.sourceId)
		const b = byId.get(r.targetId)
		if (!a || !b) continue
		if (r.waypoints?.length) out[r.id] = routeThrough(a, b, r.waypoints)
		else if (r.route === 'straight' || overlaps(a, b)) out[r.id] = straightRoute(a, b)
		else {
			const [sa, sb] = chooseSides(a, b)
			addEnd(sa, a, { relId: r.id, terminal: 'start', other: b })
			addEnd(sb, b, { relId: r.id, terminal: 'end', other: a })
			auto.push({ r, a, b, sa, sb })
		}
	}

	const ports = distributePorts(ends, byId)
	auto.sort((p, q) => (p.r.id < q.r.id ? -1 : 1))
	const rest = []
	for (const job of auto) {
		const straight = tryStraight(job, ports, ends, obstacles)
		if (straight) out[job.r.id] = straight
		else rest.push(job)
	}
	const used = Object.values(out).flatMap(usedSegments)
	for (const job of rest) {
		const { r, a, b, sa, sb } = job
		const pa = ports.get(`${r.id}|start`)
		const pb = ports.get(`${r.id}|end`)
		const s1 = { x: pa.x + DIR[sa].x * MARGIN, y: pa.y + DIR[sa].y * MARGIN }
		const s2 = { x: pb.x + DIR[sb].x * MARGIN, y: pb.y + DIR[sb].y * MARGIN }
		const path = gridRoute(s1, DIR[sa], s2, DIR[sb], obstaclesFor(job, obstacles), { used })
		out[r.id] = simplify(path ? [pa, ...path, pb] : orthogonalRoute(a, b))
		used.push(...usedSegments(out[r.id]))
	}
	return out
}
