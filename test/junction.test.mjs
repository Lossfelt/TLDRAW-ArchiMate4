import { test } from 'node:test'
import assert from 'node:assert/strict'
import TABLE from '../src/board/model/relationships.js'
import { checkRelation } from '../src/board/model/validate.js'
import { junctionStatus, junctionChoices } from '../src/board/model/junction.js'

const nodes = new Map([
	['p1', 'Process'],
	['p2', 'Process'],
	['p3', 'Process'],
	['obj', 'BusinessObject'],
	['j', 'AndJunction'],
	['k', 'OrJunction'],
])
const rel = (id, source, target, relType = 'Triggering') => ({ id, source, target, relType })

test('forutsetning: Process triggers Process er gyldig, Process triggers BusinessObject ikke', () => {
	assert.notEqual(checkRelation(TABLE, 'Process', 'Triggering', 'Process').status, 'invalid')
	assert.equal(checkRelation(TABLE, 'Process', 'Triggering', 'BusinessObject').status, 'invalid')
})

test('triggering via And-junction mellom prosesser er gyldig', () => {
	const st = junctionStatus(TABLE, nodes, [rel('a', 'p1', 'j'), rel('b', 'j', 'p2'), rel('c', 'j', 'p3')])
	for (const id of ['a', 'b', 'c']) assert.notEqual(st.get(id).status, 'invalid')
})

test('blandede typer via junction er ugyldig', () => {
	const st = junctionStatus(TABLE, nodes, [rel('a', 'p1', 'j'), rel('b', 'j', 'p2', 'Flow')])
	assert.equal(st.get('a').status, 'invalid')
	assert.match(st.get('b').reason, /Blandede/)
})

test('junction kan ikke skape en relasjon som ellers er ugyldig', () => {
	const st = junctionStatus(TABLE, nodes, [rel('a', 'p1', 'j'), rel('b', 'j', 'obj')])
	assert.equal(st.get('b').status, 'invalid')
})

test('kjede av junctions behandles som én', () => {
	const st = junctionStatus(TABLE, nodes, [rel('a', 'p1', 'j'), rel('m', 'j', 'k'), rel('b', 'k', 'obj')])
	assert.equal(st.get('m').status, 'invalid')
})

test('specialization og composition kan ikke gå via junction', () => {
	const st = junctionStatus(TABLE, nodes, [rel('a', 'p1', 'j', 'Specialization')])
	assert.equal(st.get('a').status, 'invalid')
})

test('junctionChoices respekterer typen junctionen allerede har', () => {
	const choices = junctionChoices(TABLE, nodes, [rel('a', 'p1', 'j')], 'j', 'p2').map((c) => c.relType)
	assert.deepEqual(choices, ['Triggering'])
	const open = junctionChoices(TABLE, nodes, [], 'p1', 'j').map((c) => c.relType)
	assert.ok(open.includes('Flow') && open.includes('Triggering') && !open.includes('Specialization'))
})

test('bare én relasjon per junction-gruppe viser feilmeldingen', () => {
	const st = junctionStatus(TABLE, nodes, [rel('b', 'j', 'obj'), rel('a', 'p1', 'j')])
	assert.equal(st.get('a').lead, 'a')
	assert.equal(st.get('b').lead, 'a')
})
