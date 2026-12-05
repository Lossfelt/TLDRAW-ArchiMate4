import { test } from 'node:test'
import assert from 'node:assert/strict'
import TABLE from '../src/board/model/relationships.js'
import { nestingChoices, nestingStatus } from '../src/board/model/nesting.js'

test('nestingChoices gir gyldige typer fra forelder til barn, komposisjon/aggregering først', () => {
	const c = nestingChoices(TABLE, 'ApplicationComponent', ['ApplicationComponent']).map((x) => x.relType)
	assert.ok(c.length > 0)
	assert.deepEqual(c.slice(0, 2), ['Composition', 'Aggregation'])
})

test('nestingChoices med flere barn gir bare felles typer', () => {
	const one = new Set(nestingChoices(TABLE, 'BusinessActor', ['Role']).map((x) => x.relType))
	const both = nestingChoices(TABLE, 'BusinessActor', ['Role', 'BusinessObject']).map((x) => x.relType)
	for (const t of both) assert.ok(one.has(t), t)
	assert.ok(both.length <= one.size)
})

test('Grouping kan nest alt med aggregering', () => {
	for (const t of ['BusinessActor', 'Goal', 'Node', 'WorkPackage']) {
		assert.ok(nestingChoices(TABLE, 'Grouping', [t]).some((x) => x.relType === 'Aggregation'), t)
	}
})

test('nestingStatus', () => {
	assert.equal(nestingStatus(TABLE, null, 'Role', null), 'none')
	assert.equal(nestingStatus(TABLE, 'BusinessActor', 'Role', null), 'missing')
	assert.notEqual(nestingStatus(TABLE, 'BusinessActor', 'Role', { relType: 'Assignment' }), 'invalid')
	assert.equal(nestingStatus(TABLE, 'BusinessObject', 'BusinessActor', { relType: 'Assignment' }), 'invalid')
})

test('fitAroundChildren hindrer at forelderen blir mindre enn barna', async () => {
	const { fitAroundChildren, CHILD_PAD } = await import('../src/board/model/nesting.js')
	const kids = [{ x: 100, y: 100, w: 50, h: 30 }]
	// Dratt fra venstre kant forbi barnet: venstre kant stopper før barnet.
	const r = fitAroundChildren({ x: 120, y: 0, w: 200, h: 200 }, kids)
	assert.equal(r.x, 100 - CHILD_PAD.side)
	assert.equal(r.x + r.w, 320)
	// Krympet ovenfra: plass til navnet over barnet.
	assert.equal(fitAroundChildren({ x: 0, y: 90, w: 300, h: 100 }, kids).y, 100 - CHILD_PAD.top)
	// Stor nok fra før: uendret.
	assert.deepEqual(fitAroundChildren({ x: 0, y: 0, w: 300, h: 300 }, kids), { x: 0, y: 0, w: 300, h: 300 })
})

test('nestingChoices legger Association sist, også når den er den eneste direkte', () => {
	const c = nestingChoices(TABLE, 'ApplicationComponent', ['Function'])
	assert.equal(c[0].relType, 'Assignment')
	assert.equal(c.at(-1).relType, 'Association')
})
