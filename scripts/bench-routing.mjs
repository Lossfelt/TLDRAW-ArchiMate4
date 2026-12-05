// Måler hvor lang tid én full ruting av en side tar (planRoutes, det main.js kjører etter
// hver endring). Syntetiske diagrammer: elementer i rutenett, relasjoner mellom tilfeldige par.
//   node scripts/bench-routing.mjs [antall relasjoner ...]
import { planRoutes } from '../src/board/model/layout.js'

const counts = process.argv.slice(2).map(Number).filter(Boolean)
const RELS = counts.length ? counts : [50, 100, 200]
const RUNS = 10

// Fast frø, så målingene kan gjentas.
function rng(seed) {
	return () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32)
}

/** n relasjoner, ca. 0,6 elementer per relasjon. `reach`: maks avstand i rutenettceller (Infinity = hvor som helst). */
function diagram(n, reach) {
	const rand = rng(n * 7 + (reach === Infinity ? 1 : 0))
	const count = Math.max(4, Math.round(n * 0.6))
	const cols = Math.ceil(Math.sqrt(count * 1.6))
	const elements = Array.from({ length: count }, (_, i) => ({
		id: `e${i}`, x: (i % cols) * 220, y: Math.floor(i / cols) * 130, w: 160, h: 70, point: false, ancestors: [],
	}))
	const cell = (i) => ({ c: i % cols, r: Math.floor(i / cols) })
	const rels = []
	while (rels.length < n) {
		const a = Math.floor(rand() * count)
		const b = Math.floor(rand() * count)
		const ca = cell(a), cb = cell(b)
		if (a === b || Math.max(Math.abs(ca.c - cb.c), Math.abs(ca.r - cb.r)) > reach) continue
		rels.push({ id: `r${rels.length}`, sourceId: `e${a}`, targetId: `e${b}`, route: 'orthogonal', waypoints: [] })
	}
	return { elements, rels }
}

function measure({ elements, rels }) {
	planRoutes(elements, rels) // oppvarming
	const times = []
	for (let i = 0; i < RUNS; i++) {
		const t = performance.now()
		planRoutes(elements, rels)
		times.push(performance.now() - t)
	}
	times.sort((x, y) => x - y)
	return { median: times[RUNS >> 1], max: times.at(-1) }
}

const fmt = (ms) => `${ms.toFixed(1).padStart(7)} ms`
console.log(`Node ${process.version}, median og maks av ${RUNS} kjøringer\n`)
console.log('relasjoner  elementer  oppsett              median       maks')
for (const n of RELS) {
	for (const [label, reach] of [['naboer (≤ 2 celler)', 2], ['hvor som helst', Infinity]]) {
		const d = diagram(n, reach)
		const { median, max } = measure(d)
		console.log(`${String(n).padStart(10)}  ${String(d.elements.length).padStart(9)}  ${label.padEnd(20)} ${fmt(median)} ${fmt(max)}`)
	}
}
