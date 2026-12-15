import { test } from 'node:test'
import assert from 'node:assert/strict'
import TABLE from '../src/board/model/relationships.js'
import { lintRecords } from '../src/board/model/lint.js'
import { fileURLToPath } from 'node:url'
import { readRecords } from '../scripts/lib/tldrawFile.mjs'

const page = { typeName: 'page', id: 'page:p', name: 'P' }
const el = (id, elementType, name = id, parentId = 'page:p', meta = {}) => ({
	typeName: 'shape', type: 'archimate-element', id: `shape:${id}`, parentId, meta, props: { elementType, name },
})
const rel = (id, relType, from, to) => [
	{ typeName: 'shape', type: 'archimate-relation', id: `shape:${id}`, parentId: 'page:p', meta: {}, props: { relType } },
	...[['start', from], ['end', to]].filter(([, t]) => t).map(([terminal, t]) => ({
		typeName: 'binding', type: 'archimate-rel', id: `binding:${id}${terminal}`, fromId: `shape:${id}`, toId: `shape:${t}`, props: { terminal },
	})),
]
const codes = (records) => lintRecords(TABLE, [page, ...records]).map((f) => f.code).sort()

test('gyldig modell gir ingen funn', () => {
	assert.deepEqual(codes([el('a', 'BusinessActor'), el('r', 'Role'), ...rel('x', 'Assignment', 'a', 'r')]), [])
})

test('ugyldig, utledet og løs relasjon', () => {
	assert.deepEqual(codes([el('o', 'BusinessObject'), el('a', 'BusinessActor'), ...rel('x', 'Assignment', 'o', 'a')]), ['invalid-relation'])
	assert.deepEqual(codes([el('c', 'ApplicationComponent'), el('s', 'Service'), ...rel('x', 'Realization', 'c', 's')]), ['derived-relation'])
	assert.deepEqual(codes([el('a', 'BusinessActor'), ...rel('x', 'Assignment', 'a', null)]), ['dangling-relation'])
})

test('elementer: ukjent type og uten navn', () => {
	assert.deepEqual(codes([el('a', 'Constraint'), el('b', 'Goal', '  ')]), ['unknown-element', 'unnamed-element'])
	assert.deepEqual(codes([el('j', 'AndJunction', ''), el('a', 'Process'), el('b', 'Process'), el('c', 'Process'),
		...rel('1', 'Triggering', 'a', 'j'), ...rel('2', 'Triggering', 'j', 'b'), ...rel('3', 'Triggering', 'j', 'c')]), [])
})

test('junction: ugyldig kjede rapporteres én gang, ufullstendig junction varsles', () => {
	const recs = [el('j', 'OrJunction', ''), el('p', 'Process'), el('o1', 'BusinessObject'), el('o2', 'BusinessObject'),
		...rel('1', 'Triggering', 'p', 'j'), ...rel('2', 'Triggering', 'j', 'o1'), ...rel('3', 'Triggering', 'j', 'o2')]
	assert.deepEqual(codes(recs), ['invalid-junction'])
	assert.deepEqual(codes([el('j', 'AndJunction', ''), el('p', 'Process'), ...rel('1', 'Triggering', 'j', 'p')]), ['junction-incomplete'])
})

test('nesting: mangler, ugyldig, rest etter uttak', () => {
	const parent = el('par', 'BusinessActor')
	assert.deepEqual(codes([parent, el('k', 'Role', 'k', 'shape:par')]), ['nesting-missing'])
	assert.deepEqual(codes([parent, el('k', 'Role', 'k', 'shape:par', { nesting: { relType: 'Assignment' } })]), [])
	assert.deepEqual(codes([el('par', 'BusinessObject'), el('k', 'BusinessActor', 'k', 'shape:par', { nesting: { relType: 'Assignment' } })]), ['nesting-invalid'])
	assert.deepEqual(codes([el('k', 'Role', 'k', 'page:p', { nesting: { relType: 'Assignment' } })]), ['stale-nesting'])
})

test('duplikat og foreldreløs binding', () => {
	const base = [el('a', 'BusinessActor'), el('r', 'Role')]
	assert.deepEqual(codes([...base, ...rel('x', 'Assignment', 'a', 'r'), ...rel('y', 'Assignment', 'a', 'r')]), ['duplicate-relation'])
	const orphan = { typeName: 'binding', type: 'archimate-rel', id: 'binding:z', fromId: 'shape:a', toId: 'shape:r', props: { terminal: 'start' } }
	assert.deepEqual(codes([...base, orphan]), ['orphan-binding'])
})

test('funn får side også for nestede elementer', () => {
	const [f] = lintRecords(TABLE, [page, el('par', 'BusinessActor'), el('k', 'Role', 'k', 'shape:par')])
	assert.equal(f.pageId, 'page:p')
})

test('readRecords leser .tldraw (zip med SQLite)', async () => {
	const records = await readRecords(fileURLToPath(new URL('../examples/alle-elementer.tldraw', import.meta.url)))
	assert.ok(records.some((r) => r.typeName === 'page' && r.name === 'Nesting'))
	assert.ok(records.filter((r) => r.type === 'archimate-element').length >= 42)
})

test('notater og koblinger til dem gir ingen funn, men Connection uten notat er en feil', () => {
	assert.deepEqual(codes([el('n', 'Note', ''), el('a', 'BusinessActor'), ...rel('c', 'Connection', 'n', 'a')]), [])
	assert.deepEqual(codes([el('a', 'BusinessActor'), el('b', 'BusinessActor', 'B'), ...rel('c', 'Connection', 'a', 'b')]), ['invalid-connection'])
})
