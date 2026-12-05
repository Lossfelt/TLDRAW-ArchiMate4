import { test } from 'node:test'
import assert from 'node:assert/strict'
import { gridRoute } from '../src/board/model/router.js'
import { planRoutes, chooseSides } from '../src/board/model/layout.js'
import { routeThrough, dragSegment } from '../src/board/model/manualRoute.js'
import { segments } from '../src/board/model/route.js'

const box = (id, x, y, w = 100, h = 50) => ({ id, x, y, w, h })
const orthogonal = (pts) => segments(pts).every((s) => s.orient !== 'd')
const crosses = (pts, b) =>
	segments(pts).some(({ p, q }) => {
		const mx = (p.x + q.x) / 2
		const my = (p.y + q.y) / 2
		return mx > b.x && mx < b.x + b.w && my > b.y && my < b.y + b.h
	})

test('gridRoute går rett når veien er fri', () => {
	const pts = gridRoute({ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 100, y: 0 }, { x: -1, y: 0 }, [])
	assert.deepEqual(pts.at(0), { x: 0, y: 0 })
	assert.deepEqual(pts.at(-1), { x: 100, y: 0 })
	assert.ok(pts.every((p) => p.y === 0))
})

test('gridRoute går rundt en hindring', () => {
	const wall = { x: 40, y: -30, w: 20, h: 60 }
	const pts = gridRoute({ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 100, y: 0 }, { x: -1, y: 0 }, [wall])
	assert.ok(pts, 'fant sti')
	assert.ok(pts.some((p) => Math.abs(p.y) >= 30), 'går utenom veggen')
})

test('planRoutes unngår element som ligger i veien', () => {
	const a = box('a', 0, 0)
	const mid = box('m', 200, 0)
	const b = box('b', 400, 0)
	const out = planRoutes([a, mid, b], [{ id: 'r', sourceId: 'a', targetId: 'b', route: 'orthogonal', waypoints: [] }])
	assert.ok(orthogonal(out.r))
	assert.ok(!crosses(out.r, mid), JSON.stringify(out.r))
})

test('planRoutes fordeler to relasjoner på samme side', () => {
	const a = box('a', 0, 100)
	const out = planRoutes(
		[a, box('b', 300, 0), box('c', 300, 200)],
		[
			{ id: 'r1', sourceId: 'a', targetId: 'b', route: 'orthogonal', waypoints: [] },
			{ id: 'r2', sourceId: 'a', targetId: 'c', route: 'orthogonal', waypoints: [] },
		]
	)
	assert.equal(out.r1[0].x, 100)
	assert.equal(out.r2[0].x, 100)
	assert.ok(out.r1[0].y < out.r2[0].y, 'relasjonen til elementet over får porten øverst')
})

test('chooseSides', () => {
	assert.deepEqual(chooseSides(box('a', 0, 0), box('b', 300, 0)), ['e', 'w'])
	assert.deepEqual(chooseSides(box('a', 0, 300), box('b', 0, 0)), ['n', 's'])
})

test('routeThrough lager ortogonal rute gjennom waypoints', () => {
	const pts = routeThrough(box('a', 0, 0), box('b', 300, 20), [{ x: 150, y: 200 }])
	assert.ok(orthogonal(pts), JSON.stringify(pts))
	assert.ok(pts.some((p) => p.x === 150 && p.y === 200))
})

test('dragSegment på rett linje gir omvei med to waypoints', () => {
	const wps = dragSegment([{ x: 100, y: 25 }, { x: 300, y: 25 }], 0, 80)
	assert.deepEqual(wps, [{ x: 100, y: 105 }, { x: 300, y: 105 }])
	const pts = routeThrough(box('a', 0, 0), box('b', 300, 0), wps)
	assert.ok(orthogonal(pts), JSON.stringify(pts))
})

test('dragSegment på midtsegment beholder endene', () => {
	const pts = [{ x: 100, y: 25 }, { x: 200, y: 25 }, { x: 200, y: 175 }, { x: 300, y: 175 }]
	assert.deepEqual(dragSegment(pts, 1, 30), [{ x: 230, y: 25 }, { x: 230, y: 175 }])
})

test('to ruter gjennom samme kanal legger seg ikke oppå hverandre', () => {
	// To par som begge naturlig går langs samme horisontale linje under et hinder.
	const els = [box('a1', 0, 0), box('b1', 600, 100), box('a2', 0, 200), box('b2', 600, 100 - 60), box('m', 250, 60, 100, 100)]
	const out = planRoutes(els, [
		{ id: 'r1', sourceId: 'a1', targetId: 'b1', route: 'orthogonal', waypoints: [] },
		{ id: 'r2', sourceId: 'a2', targetId: 'b2', route: 'orthogonal', waypoints: [] },
	])
	const segs = (pts) => segments(pts).filter((s) => s.orient !== 'd')
	for (const s of segs(out.r1)) {
		for (const t of segs(out.r2)) {
			if (s.orient !== t.orient) continue
			const axis = s.orient === 'h' ? 'y' : 'x'
			const along = s.orient === 'h' ? 'x' : 'y'
			if (Math.abs(s.p[axis] - t.p[axis]) > 0.5) continue
			const lo = Math.max(Math.min(s.p[along], s.q[along]), Math.min(t.p[along], t.q[along]))
			const hi = Math.min(Math.max(s.p[along], s.q[along]), Math.max(t.p[along], t.q[along]))
			assert.ok(hi - lo < 1, `overlapp ${JSON.stringify([s, t])}`)
		}
	}
})

test('nesten parallelle segmenter (under en halv fil fra hverandre) regnes som overlapp', async () => {
	// Gjenskaper feil sett på et ekte board: to elementkanter 0,7 px fra hverandre ga to «ulike» linjer.
	const { gridRoute } = await import('../src/board/model/router.js')
	const used = [{ orient: 'h', c: 99.3, lo: -100, hi: 500 }]
	const obstacle = { x: 10, y: 110, w: 300, h: 60 }
	const pts = gridRoute({ x: 0, y: 150 }, { x: 0, y: -1 }, { x: 200, y: 100 }, { x: 0, y: 1 }, [obstacle], { used })
	const shared = pts.some((p, i) => i > 0 && Math.abs(p.y - 99.3) < 4 && Math.abs(pts[i - 1].y - 99.3) < 4 && Math.abs(p.x - pts[i - 1].x) > 1)
	assert.ok(!shared, JSON.stringify(pts))
})

test('motstående sider med overlapp gir rett linje selv om målet har flere porter', () => {
	// Som på boardet: Business Actor -> sdfsdfdsf, der sdfsdfdsf også får en relasjon ovenfra-venstre.
	const actor = box('actor', -226, 104, 160, 70)
	const target = box('t', 525, 104, 160, 70)
	const other = box('o', 0, -68, 160, 70)
	const out = planRoutes([actor, target, other], [
		{ id: 'r1', sourceId: 'actor', targetId: 't', route: 'orthogonal', waypoints: [] },
		{ id: 'r2', sourceId: 'o', targetId: 't', route: 'orthogonal', waypoints: [] },
	])
	assert.equal(out.r1.length, 2, JSON.stringify(out.r1))
	assert.equal(out.r1[0].y, out.r1[1].y)
	assert.ok(Math.abs(out.r1[1].y - out.r2.at(-1).y) >= 10, 'portene holder avstand')
})

test('1 px forskjell i høyde gir likevel rett linje', () => {
	const out = planRoutes([box('a', -146, 236, 160, 70), box('b', 114, 237, 160, 70)], [{ id: 'r', sourceId: 'a', targetId: 'b', route: 'orthogonal', waypoints: [] }])
	assert.equal(out.r.length, 2)
})

test('ikke rett linje når et element ligger i veien', () => {
	const out = planRoutes([box('a', 0, 0), box('m', 200, 0), box('b', 400, 0)], [{ id: 'r', sourceId: 'a', targetId: 'b', route: 'orthogonal', waypoints: [] }])
	assert.ok(out.r.length > 2)
})

test('snapDelta snapper til linjen til et annet segment', async () => {
	const { snapDelta } = await import('../src/board/model/manualRoute.js')
	const pts = [{ x: 0, y: 139 }, { x: 500, y: 139 }, { x: 500, y: 150 }, { x: 525, y: 150 }]
	assert.equal(snapDelta(pts, 2, -7, 8), -11)
	assert.equal(snapDelta(pts, 2, -30, 8), -30)
	const wps = dragSegment(pts, 2, -11)
	assert.equal(routeThrough(box('a', -160, 104, 160, 70), box('b', 525, 104, 160, 70), wps).length, 2)
})

test('Z-rute legger midtsegmentet midt mellom elementene', () => {
	const out = planRoutes([box('a', 0, 0), box('b', 400, 300)], [{ id: 'r', sourceId: 'a', targetId: 'b', route: 'orthogonal', waypoints: [] }])
	const segs = segments(out.r)
	const middle = segs[Math.floor(segs.length / 2)]
	const c = middle.orient === 'v' ? middle.p.x : middle.p.y
	const expected = middle.orient === 'v' ? 250 : 175
	assert.ok(Math.abs(c - expected) < 1, JSON.stringify(out.r))
})

test('relasjon fra nestet element rutes gjennom forelderen, men rundt andre elementer', () => {
	const parent = box('p', 0, 0, 300, 200)
	const child = { ...box('c', 20, 60, 100, 50), ancestors: ['p'] }
	const target = box('t', 500, 300)
	// Hinderet ligger der en enkel Z-rute (reserveløsningen når A* ikke finner vei) ville gått.
	const blocker = box('x', 302, 150, 40, 120)
	const out = planRoutes([parent, child, target, blocker], [{ id: 'r', sourceId: 'c', targetId: 't', route: 'orthogonal', waypoints: [] }])
	assert.ok(orthogonal(out.r), JSON.stringify(out.r))
	assert.ok(!crosses(out.r, blocker), JSON.stringify(out.r))
	// Uten forfedre-unntaket finner A* ingen vei ut og faller tilbake til en enkel Z-rute.
	// Ruten skal starte på barnets kant.
	const start = out.r[0]
	const onEdge = start.x === 120 || start.x === 20 || start.y === 60 || start.y === 110
	assert.ok(onEdge, JSON.stringify(start))
})
