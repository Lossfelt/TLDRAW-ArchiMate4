// Planlegger rutene for alle relasjoner på en side: sidevalg, fordeling langs siden,
// og ruting rundt elementer. Ren logikk; main.js skriver resultatet til shapene.
import { center } from './geometry.js'
import { straightRoute, orthogonalRoute, simplify } from './route.js'
import { gridRoute, usedSegments } from './router.js'
import { routeThrough } from './manualRoute.js'

export const MARGIN = 14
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

function distributePorts(ends, byId) {
	const ports = new Map()
	for (const [key, list] of ends) {
		const sep = key.indexOf('|')
		const side = key.slice(0, sep)
		const box = byId.get(key.slice(sep + 1))
		const along = side === 'n' || side === 's' ? 'x' : 'y'
		list.sort((p, q) => center(p.other)[along] - center(q.other)[along] || (p.relId < q.relId ? -1 : 1))
		list.forEach((e, k) => ports.set(`${e.relId}|${e.terminal}`, portOn(box, side, k, list.length)))
	}
	return ports
}

/**
 * @param elements [{id, x, y, w, h}] sidekoordinater
 * @param relations [{id, sourceId, targetId, route, waypoints}]
 * @returns {Record<string, Array<{x,y}>>} rute per relasjon, i sidekoordinater
 */
export function planRoutes(elements, relations) {
	const byId = new Map(elements.map((e) => [e.id, e]))
	const obstacles = elements.map((e) => inflate(e, MARGIN))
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
	const used = Object.values(out).flatMap(usedSegments)
	auto.sort((p, q) => (p.r.id < q.r.id ? -1 : 1))
	for (const { r, a, b, sa, sb } of auto) {
		const pa = ports.get(`${r.id}|start`)
		const pb = ports.get(`${r.id}|end`)
		const s1 = { x: pa.x + DIR[sa].x * MARGIN, y: pa.y + DIR[sa].y * MARGIN }
		const s2 = { x: pb.x + DIR[sb].x * MARGIN, y: pb.y + DIR[sb].y * MARGIN }
		const path = gridRoute(s1, DIR[sa], s2, DIR[sb], obstacles, { used })
		out[r.id] = simplify(path ? [pa, ...path, pb] : orthogonalRoute(a, b))
		used.push(...usedSegments(out[r.id]))
	}
	return out
}
