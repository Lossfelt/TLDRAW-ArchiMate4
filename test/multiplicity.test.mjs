import { test } from 'node:test'
import assert from 'node:assert/strict'
import TABLE from '../src/board/model/relationships.js'
import { isMultiplicity } from '../src/board/model/multiplicity.js'
import { lintRecords } from '../src/board/model/lint.js'
import { toExchange } from '../src/convert/exchangeExport.js'
import { fromExchange } from '../src/convert/exchangeImport.js'

test('gyldige og ugyldige multiplicity-verdier', () => {
	for (const v of ['', '1', '12', '*', '0..1', '1..*', '0..*', '2..5']) assert.ok(isMultiplicity(v), v)
	for (const v of ['0', '-1', '1..1', '3..2', 'a', '1..', '..*', '1-*', '1,*']) assert.ok(!isMultiplicity(v), v)
})

const page = { typeName: 'page', id: 'page:p', name: 'P', index: 'a1' }
const el = (id, elementType, x = 0) => ({
	typeName: 'shape', type: 'archimate-element', id: `shape:${id}`, parentId: 'page:p', x, y: 0, meta: {},
	props: { elementType, layer: 'business', name: elementType === 'AndJunction' ? '' : id, w: 120, h: 55 },
})
const rel = (id, relType, from, to, props) => [
	{ typeName: 'shape', type: 'archimate-relation', id: `shape:${id}`, parentId: 'page:p', x: 0, y: 0, meta: {}, props: { relType, points: [], ...props } },
	{ typeName: 'binding', type: 'archimate-rel', id: `binding:${id}s`, fromId: `shape:${id}`, toId: `shape:${from}`, props: { terminal: 'start' } },
	{ typeName: 'binding', type: 'archimate-rel', id: `binding:${id}e`, fromId: `shape:${id}`, toId: `shape:${to}`, props: { terminal: 'end' } },
]
const codes = (records) => lintRecords(TABLE, [page, ...records]).map((f) => f.code).sort()

test('lint: ugyldig format og multiplicity mot junction', () => {
	const a = el('a', 'BusinessActor')
	const r = el('r', 'Role', 200)
	assert.deepEqual(codes([a, r, ...rel('x', 'Assignment', 'a', 'r', { sourceMult: '1', targetMult: '1..*' })]), [])
	assert.deepEqual(codes([a, r, ...rel('x', 'Assignment', 'a', 'r', { targetMult: '3..2' })]), ['invalid-multiplicity'])
	const j = el('j', 'AndJunction', 100)
	const p = [el('p1', 'Process'), el('p2', 'Process', 200), el('p3', 'Process', 300)]
	const chain = [...rel('1', 'Triggering', 'p1', 'j', { targetMult: '1' }), ...rel('2', 'Triggering', 'j', 'p2'), ...rel('3', 'Triggering', 'j', 'p3')]
	assert.deepEqual(codes([j, ...p, ...chain]), ['multiplicity-on-junction'])
})

test('Exchange: multiplicity som egenskaper, og tilbake', () => {
	const records = [page, el('a', 'BusinessActor'), el('r', 'Role', 200), ...rel('x', 'Assignment', 'a', 'r', { sourceMult: '1', targetMult: '0..*' })]
	const { xml } = toExchange(records)
	assert.match(xml, /<name>ArchiMate 4 source multiplicity<\/name>/)
	const [{ shapes }] = fromExchange(xml).pages
	const r = shapes.find((s) => s.type === 'archimate-relation')
	assert.equal(r.props.sourceMult, '1')
	assert.equal(r.props.targetMult, '0..*')
	assert.ok(!(r.meta.properties ?? []).some((p) => /multiplicity/.test(p.name)), 'egenskapene fjernes ved import')
})
