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
