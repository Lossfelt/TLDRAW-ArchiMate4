import { test } from 'node:test'
import assert from 'node:assert/strict'
import TABLE from '../src/board/model/relationships.js'
import { checkRelation, allowedRelations } from '../src/board/model/validate.js'

test('direkte relasjoner fra B.5', () => {
	assert.equal(checkRelation(TABLE, 'BusinessActor', 'Assignment', 'Role').status, 'direct')
	assert.equal(checkRelation(TABLE, 'Service', 'Serving', 'Process').status, 'direct')
})

test('utledet relasjon', () => {
	assert.equal(checkRelation(TABLE, 'ApplicationComponent', 'Realization', 'Service').status, 'derived')
})

test('ugyldig relasjon', () => {
	assert.equal(checkRelation(TABLE, 'Node', 'Composition', 'ApplicationComponent').status, 'invalid')
})

test('aggregation og composition deler bokstaven g', () => {
	const a = checkRelation(TABLE, 'ApplicationComponent', 'Aggregation', 'ApplicationComponent').status
	const c = checkRelation(TABLE, 'ApplicationComponent', 'Composition', 'ApplicationComponent').status
	assert.equal(a, c)
	assert.notEqual(a, 'invalid')
})

test('ukjent type eller relasjon gir unknown', () => {
	assert.equal(checkRelation(TABLE, 'BusinessRole', 'Serving', 'Process').status, 'unknown')
	assert.equal(checkRelation(TABLE, 'Role', 'Uses', 'Process').status, 'unknown')
})

test('allowedRelations lister tillatte typer', () => {
	const types = allowedRelations(TABLE, 'Service', 'Process').map((r) => r.relType)
	assert.ok(types.includes('Serving'))
	assert.ok(!types.includes('Composition'))
})
