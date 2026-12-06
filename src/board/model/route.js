// Ortogonal ruting mellom to bokser og «hopp» der linjer krysser. Ren logikk, uten tldraw.
import { clipToBox, center } from './geometry.js'

const MIN_OVERLAP = 10

/** Rett linje fra kant til kant. */
export function straightRoute(a, b) {
	return [clipToBox(a, center(b)), clipToBox(b, center(a))]
}

/**
 * Ortogonal rute (sidekoordinater) fra boks a til boks b.
 * Rett linje når boksene overlapper nok på tvers, ellers Z-form (H-V-H eller V-H-V).
 */
export function orthogonalRoute(a, b) {
	const ac = center(a)
	const bc = center(b)
	const gapX = Math.max(b.x - (a.x + a.w), a.x - (b.x + b.w))
	const gapY = Math.max(b.y - (a.y + a.h), a.y - (b.y + b.h))
	if (gapX <= 0 && gapY <= 0) return straightRoute(a, b)

	if (gapX >= gapY) {
		const right = bc.x > ac.x
		const x1 = right ? a.x + a.w : a.x
		const x2 = right ? b.x : b.x + b.w
		const lo = Math.max(a.y, b.y)
		const hi = Math.min(a.y + a.h, b.y + b.h)
		if (hi - lo >= MIN_OVERLAP) return [{ x: x1, y: (lo + hi) / 2 }, { x: x2, y: (lo + hi) / 2 }]
		const mx = (x1 + x2) / 2
		return [{ x: x1, y: ac.y }, { x: mx, y: ac.y }, { x: mx, y: bc.y }, { x: x2, y: bc.y }]
	}

	const down = bc.y > ac.y
	const y1 = down ? a.y + a.h : a.y
	const y2 = down ? b.y : b.y + b.h
	const lo = Math.max(a.x, b.x)
	const hi = Math.min(a.x + a.w, b.x + b.w)
	if (hi - lo >= MIN_OVERLAP) return [{ x: (lo + hi) / 2, y: y1 }, { x: (lo + hi) / 2, y: y2 }]
	const my = (y1 + y2) / 2
	return [{ x: ac.x, y: y1 }, { x: ac.x, y: my }, { x: bc.x, y: my }, { x: bc.x, y: y2 }]
}

/** Segmenter med retning: 'h', 'v' eller 'd' (diagonal). */
export function segments(points) {
	const out = []
	for (let i = 0; i < points.length - 1; i++) {
		const p = points[i]
		const q = points[i + 1]
		const orient = Math.abs(p.y - q.y) < 0.01 ? 'h' : Math.abs(p.x - q.x) < 0.01 ? 'v' : 'd'
		out.push({ p, q, orient })
	}
	return out
}

const inside = (v, a, b, margin) => v > Math.min(a, b) + margin && v < Math.max(a, b) - margin

/**
 * Krysningspunkter der denne rutens horisontale segmenter krysser andre ruters vertikale.
 * Bare horisontale segmenter hopper, så hver krysning tegnes én gang.
 * @returns {Array<number[]>} x-verdier per segmentindeks
 */
export function findJumps(points, others, radius = 5) {
	const mine = segments(points)
	const verticals = others.flatMap((o) => segments(o).filter((s) => s.orient === 'v'))
	return mine.map((s) => {
		if (s.orient !== 'h') return []
		const y = s.p.y
		return verticals
			.filter((v) => inside(v.p.x, s.p.x, s.q.x, radius) && inside(y, v.p.y, v.q.y, radius))
			.map((v) => v.p.x)
			.sort((a, b) => (s.q.x > s.p.x ? a - b : b - a))
	})
}

/** SVG-path for ruten med halvsirkelhopp (bue over linjen). */
export function pathWithJumps(points, jumps = [], radius = 5) {
	const f = (n) => Math.round(n * 100) / 100
	let d = `M${f(points[0].x)} ${f(points[0].y)}`
	segments(points).forEach((s, i) => {
		const dir = Math.sign(s.q.x - s.p.x)
		for (const x of jumps[i] ?? []) {
			d += ` L${f(x - dir * radius)} ${f(s.p.y)}`
			d += ` A${radius} ${radius} 0 0 ${dir > 0 ? 1 : 0} ${f(x + dir * radius)} ${f(s.p.y)}`
		}
		d += ` L${f(s.q.x)} ${f(s.q.y)}`
	})
	return d
}

/** Fjerner like punkter etter hverandre og midtpunkter på rette strekk. */
export function simplify(points) {
	const same = (p, q) => Math.abs(p.x - q.x) < 0.01 && Math.abs(p.y - q.y) < 0.01
	const dedup = points.filter((p, i) => i === 0 || !same(p, points[i - 1]))
	return dedup.filter((p, i) => {
		if (i === 0 || i === dedup.length - 1) return true
		const a = dedup[i - 1]
		const b = dedup[i + 1]
		const collinear = (Math.abs(a.x - p.x) < 0.01 && Math.abs(p.x - b.x) < 0.01) || (Math.abs(a.y - p.y) < 0.01 && Math.abs(p.y - b.y) < 0.01)
		return !collinear
	})
}

/** Vinkel i grader for et segment fra p til q. */
export function angle(p, q) {
	return (Math.atan2(q.y - p.y, q.x - p.x) * 180) / Math.PI
}

/** Midtpunktet på det lengste segmentet: der navnet på en relasjon står. Ved likt, det første. */
export function labelAnchor(points) {
	let best = null
	let bestLen = -1
	for (let i = 0; i < points.length - 1; i++) {
		const p = points[i]
		const q = points[i + 1]
		const len = Math.hypot(q.x - p.x, q.y - p.y)
		if (len > bestLen + 0.01) {
			bestLen = len
			best = { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 }
		}
	}
	return best ?? points[0] ?? { x: 0, y: 0 }
}
