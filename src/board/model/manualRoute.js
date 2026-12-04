// Manuelle ruter: brukeren har flyttet segmenter, og knekkpunktene lagres som waypoints
// (sidekoordinater). Ruten går ortogonalt fra kilde, gjennom punktene, til mål.
import { center, clipToBox } from './geometry.js'
import { simplify, segments } from './route.js'

const within = (v, lo, hi) => v >= lo && v <= hi

/** Port på boksens kant mot punktet p, og om ruten går vertikalt ut fra den. */
export function portToward(box, p) {
	const r = box.x + box.w
	const b = box.y + box.h
	const outsideY = p.y < box.y || p.y > b
	const outsideX = p.x < box.x || p.x > r
	if (within(p.x, box.x, r) && outsideY) return { port: { x: p.x, y: p.y < box.y ? box.y : b }, vertical: true }
	if (within(p.y, box.y, b) && outsideX) return { port: { x: p.x < box.x ? box.x : r, y: p.y }, vertical: false }
	if (!outsideX && !outsideY) return { port: clipToBox(box, p), vertical: false }
	const c = center(box)
	const gapX = Math.max(box.x - p.x, p.x - r)
	const gapY = Math.max(box.y - p.y, p.y - b)
	if (gapY > gapX) return { port: { x: c.x, y: p.y < box.y ? box.y : b }, vertical: true }
	return { port: { x: p.x < box.x ? box.x : r, y: c.y }, vertical: false }
}

const aligned = (p, q) => Math.abs(p.x - q.x) < 0.01 || Math.abs(p.y - q.y) < 0.01

/** Ortogonal rute fra a gjennom waypoints til b. */
export function routeThrough(a, b, waypoints) {
	const first = portToward(a, waypoints[0])
	const last = portToward(b, waypoints.at(-1))
	const pts = [first.port]
	let vertical = first.vertical
	const all = [...waypoints, last.port]
	all.forEach((q, idx) => {
		const p = pts.at(-1)
		const isLast = idx === all.length - 1
		if (!aligned(p, q)) {
			// Siste strekk må treffe målet vinkelrett på siden: velg albuen etter det.
			const goVerticalFirst = isLast ? !last.vertical : vertical
			pts.push(goVerticalFirst ? { x: p.x, y: q.y } : { x: q.x, y: p.y })
		}
		pts.push(q)
		const s = segments(pts.slice(-2))[0]
		if (s) vertical = s.orient === 'v' ? false : true
	})
	return simplify(pts)
}

/**
 * Flytter segment i vinkelrett med `delta` og returnerer nye waypoints.
 * Endesegmenter tar med seg porten som waypoint, slik at ruten får en omvei.
 * @returns {Array<{x,y}>|null} null for diagonale segmenter
 */
export function dragSegment(points, i, delta) {
	const s = segments(points)[i]
	if (!s || s.orient === 'd') return null
	const pts = points.map((p) => ({ ...p }))
	const axis = s.orient === 'h' ? 'y' : 'x'
	pts[i][axis] += delta
	pts[i + 1][axis] += delta
	const from = i === 0 ? 0 : 1
	const to = i + 1 === pts.length - 1 ? pts.length : pts.length - 1
	return pts.slice(from, to)
}

/**
 * Justerer `delta` slik at segment i snapper til linjen til et annet segment med samme
 * retning når det er nærmere enn `threshold`. Da forsvinner knekken når ruten forenkles.
 */
export function snapDelta(points, i, delta, threshold) {
	const segs = segments(points)
	const s = segs[i]
	if (!s || s.orient === 'd') return delta
	const axis = s.orient === 'h' ? 'y' : 'x'
	const target = s.p[axis] + delta
	let best = null
	segs.forEach((t, j) => {
		if (j === i || t.orient !== s.orient) return
		const d = Math.abs(t.p[axis] - target)
		if (d < threshold && (best === null || d < Math.abs(best - target))) best = t.p[axis]
	})
	return best === null ? delta : best - s.p[axis]
}
