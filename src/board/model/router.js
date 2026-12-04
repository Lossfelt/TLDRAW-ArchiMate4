// A* over et ortogonalt rutenett: linjene går langs (oppblåste) elementkanter og
// start/mål-koordinatene. Kostnad = lengde + straff per knekk. Ren logikk.

const DIRS = [
	{ x: 1, y: 0 },
	{ x: 0, y: 1 },
	{ x: -1, y: 0 },
	{ x: 0, y: -1 },
]
const EPS = 0.01

function dirIndex(v) {
	return DIRS.findIndex((d) => Math.sign(v.x) === d.x && Math.sign(v.y) === d.y)
}

const uniqSorted = (arr) => [...new Set(arr.map((v) => Math.round(v * 100) / 100))].sort((a, b) => a - b)

function strictlyInside(obstacles, x, y) {
	return obstacles.some((o) => x > o.x + EPS && x < o.x + o.w - EPS && y > o.y + EPS && y < o.y + o.h - EPS)
}

class Heap {
	constructor() {
		this.items = []
	}
	get size() {
		return this.items.length
	}
	push(item) {
		const a = this.items
		a.push(item)
		let i = a.length - 1
		while (i > 0) {
			const p = (i - 1) >> 1
			if (a[p][0] <= a[i][0]) break
			;[a[p], a[i]] = [a[i], a[p]]
			i = p
		}
	}
	pop() {
		const a = this.items
		const top = a[0]
		const last = a.pop()
		if (a.length) {
			a[0] = last
			let i = 0
			for (;;) {
				const l = 2 * i + 1
				const r = l + 1
				let m = i
				if (l < a.length && a[l][0] < a[m][0]) m = l
				if (r < a.length && a[r][0] < a[m][0]) m = r
				if (m === i) break
				;[a[m], a[i]] = [a[i], a[m]]
				i = m
			}
		}
		return top
	}
}

const LANE = 8
const OVERLAP_COST = 4
// Svak preferanse for å legge segmenter midt mellom endene (bare for å bryte uavgjort).
const CENTER_COST = 0.0005

/** Lengden et steg deler med segmenter som allerede er brukt av andre ruter. */
function overlapWith(used, x1, y1, x2, y2) {
	let total = 0
	const horizontal = Math.abs(y1 - y2) < EPS
	const c = horizontal ? y1 : x1
	const lo = horizontal ? Math.min(x1, x2) : Math.min(y1, y2)
	const hi = horizontal ? Math.max(x1, x2) : Math.max(y1, y2)
	for (const u of used) {
		if ((u.orient === 'h') !== horizontal || Math.abs(u.c - c) > LANE / 2) continue
		total += Math.max(0, Math.min(hi, u.hi) - Math.max(lo, u.lo))
	}
	return total
}

/** Segmenter fra en ferdig rute, i formatet `used` forventer. */
export function usedSegments(points) {
	const out = []
	for (let i = 0; i < points.length - 1; i++) {
		const p = points[i]
		const q = points[i + 1]
		if (Math.abs(p.y - q.y) < EPS) out.push({ orient: 'h', c: p.y, lo: Math.min(p.x, q.x), hi: Math.max(p.x, q.x) })
		else if (Math.abs(p.x - q.x) < EPS) out.push({ orient: 'v', c: p.x, lo: Math.min(p.y, q.y), hi: Math.max(p.y, q.y) })
	}
	return out
}

/**
 * Ortogonal sti fra `start` (på vei ut i `startDir`) til `end`, der `endDir` peker ut fra målet.
 * `used`: segmenter fra tidligere ruter. Å gå langs dem koster ekstra, og det legges
 * til ekstra filer ved siden av dem, så rutene ikke legger seg oppå hverandre.
 * @returns {Array<{x:number,y:number}>|null} punktene på stien, eller null hvis ingen finnes
 */
export function gridRoute(start, startDir, end, endDir, obstacles, { bendCost = 40, used = [] } = {}) {
	const lanes = (orient) => used.filter((u) => u.orient === orient).flatMap((u) => [u.c - LANE, u.c + LANE])
	const mid = { x: (start.x + end.x) / 2, y: (start.y + end.y) / 2 }
	const xs = uniqSorted([start.x, end.x, mid.x, ...obstacles.flatMap((o) => [o.x, o.x + o.w]), ...lanes('v')])
	const ys = uniqSorted([start.y, end.y, mid.y, ...obstacles.flatMap((o) => [o.y, o.y + o.h]), ...lanes('h')])
	const nx = xs.length
	const ny = ys.length
	const find = (arr, v) => arr.indexOf(Math.round(v * 100) / 100)
	const i0 = find(xs, start.x)
	const j0 = find(ys, start.y)
	const i1 = find(xs, end.x)
	const j1 = find(ys, end.y)
	const d0 = dirIndex(startDir)
	const goalDir = dirIndex({ x: -endDir.x, y: -endDir.y })
	if (d0 < 0 || goalDir < 0) return null

	const key = (i, j, d) => (i * ny + j) * 4 + d
	const g = new Float64Array(nx * ny * 4).fill(Infinity)
	const prev = new Int32Array(nx * ny * 4).fill(-1)
	const h = (i, j) => Math.abs(xs[i] - xs[i1]) + Math.abs(ys[j] - ys[j1])
	const open = new Heap()
	g[key(i0, j0, d0)] = 0
	open.push([h(i0, j0), 0, i0, j0, d0])

	while (open.size) {
		const [, cost, i, j, d] = open.pop()
		if (cost > g[key(i, j, d)]) continue
		if (i === i1 && j === j1) return reconstruct(prev, key(i, j, d), xs, ys, ny)
		for (let nd = 0; nd < 4; nd++) {
			if (nd === (d + 2) % 4) continue
			const ni = i + DIRS[nd].x
			const nj = j + DIRS[nd].y
			if (ni < 0 || nj < 0 || ni >= nx || nj >= ny) continue
			const isGoal = ni === i1 && nj === j1
			if (!isGoal && strictlyInside(obstacles, xs[ni], ys[nj])) continue
			if (strictlyInside(obstacles, (xs[i] + xs[ni]) / 2, (ys[j] + ys[nj]) / 2)) continue
			let step = Math.abs(xs[ni] - xs[i]) + Math.abs(ys[nj] - ys[j])
			step += CENTER_COST * step * (nj === j ? Math.abs(ys[j] - mid.y) : Math.abs(xs[i] - mid.x))
			if (used.length) step += OVERLAP_COST * overlapWith(used, xs[i], ys[j], xs[ni], ys[nj])
			if (nd !== d) step += bendCost
			if (isGoal && nd !== goalDir) step += bendCost
			const k = key(ni, nj, nd)
			if (cost + step < g[k]) {
				g[k] = cost + step
				prev[k] = key(i, j, d)
				open.push([cost + step + h(ni, nj), cost + step, ni, nj, nd])
			}
		}
	}
	return null
}

function reconstruct(prev, k, xs, ys, ny) {
	const pts = []
	for (let cur = k; cur !== -1; cur = prev[cur]) {
		const cell = Math.floor(cur / 4)
		pts.push({ x: xs[Math.floor(cell / ny)], y: ys[cell % ny] })
	}
	return pts.reverse()
}
