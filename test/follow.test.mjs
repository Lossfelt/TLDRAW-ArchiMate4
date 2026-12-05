import { test } from 'node:test'
import assert from 'node:assert/strict'
import { followRoutes, planRoutes } from '../src/board/model/layout.js'

const el = (id, x, y, w = 160, h = 70) => ({ id, x, y, w, h, point: false, ancestors: [] })
const rel = (extra = {}) => ({ id: 'r', sourceId: 'a', targetId: 'b', route: 'orthogonal', waypoints: [], ...extra })

test('followRoutes beholder formen og flytter bare enden som er flyttet', () => {
	const els = [el('a', 0, 0), el('b', 400, 300)]
	const planned = planRoutes(els, [rel()]).r
	const moved = [els[0], el('b', 420, 300)]
	const followed = followRoutes(moved, [rel({ points: planned })]).r
	// Startenden ligger der den lå; de indre knekkene er bevart.
	assert.deepEqual(followed[0], planned[0])
	for (const p of planned.slice(1, -1)) assert.ok(followed.some((q) => q.x === p.x || q.y === p.y))
	assert.equal(followed.length, planned.length)
})

test('followRoutes uten indre punkter gir en enkel ortogonal rute', () => {
	const els = [el('a', 0, 0), el('b', 400, 300)]
	const r = followRoutes(els, [rel({ points: [{ x: 160, y: 35 }, { x: 400, y: 35 }] })]).r
	assert.ok(r.length >= 2)
	for (let i = 1; i < r.length; i++) assert.ok(r[i].x === r[i - 1].x || r[i].y === r[i - 1].y, 'bare rette vinkler')
})

test('followRoutes bruker manuelle waypoints og rette linjer som før', () => {
	const els = [el('a', 0, 0), el('b', 400, 300)]
	const wp = [{ x: 250, y: 35 }, { x: 250, y: 335 }]
	assert.deepEqual(followRoutes(els, [rel({ waypoints: wp, points: [] })]).r, planRoutes(els, [rel({ waypoints: wp })]).r)
	assert.equal(followRoutes(els, [rel({ route: 'straight', points: [] })]).r.length, 2)
})
