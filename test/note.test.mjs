import { test } from 'node:test'
import assert from 'node:assert/strict'
import { noteChoices } from '../src/board/model/note.js'
import { typeDef, fillFor, defaultLayer } from '../src/board/model/elements.js'
import { outlinePath, innerPath } from '../src/board/model/outlines.js'
import { notationFor } from '../src/board/model/notation.js'
import { toExchange } from '../src/convert/exchangeExport.js'
import { fromExchange } from '../src/convert/exchangeImport.js'

test('notat: type, farge, lag og form med brettet hjørne', () => {
	assert.equal(typeDef('Note').outline, 'note')
	assert.equal(defaultLayer('Note'), 'common')
	assert.match(fillFor('Note', 'common'), /^#/)
	assert.match(outlinePath('note', 180, 80), /^M0 0H166L180 14V80H0Z$/)
	assert.ok(innerPath('note', 180, 80))
})

test('koblinger: bare Connection når en ende er et notat, stiplet uten pilspisser', () => {
	assert.deepEqual(noteChoices('Note', 'Process'), [{ relType: 'Connection', status: 'direct' }])
	assert.deepEqual(noteChoices('Process', 'Note'), [{ relType: 'Connection', status: 'direct' }])
	assert.equal(noteChoices('Process', 'Process'), null)
	const n = notationFor('Connection')
	assert.ok(n.dash && !n.start && !n.end)
})

test('Exchange: notat som Label og kobling som Line, og tilbake', () => {
	const records = [
		{ typeName: 'page', id: 'page:p', name: 'P', index: 'a1' },
		{ typeName: 'shape', type: 'archimate-element', id: 'shape:a', parentId: 'page:p', x: 0, y: 0, meta: {}, props: { elementType: 'BusinessActor', layer: 'business', name: 'Kunde', w: 120, h: 55 } },
		{ typeName: 'shape', type: 'archimate-element', id: 'shape:n', parentId: 'page:p', x: 200, y: 0, meta: {}, props: { elementType: 'Note', layer: 'common', name: 'Husk & sjekk', w: 180, h: 80 } },
		{ typeName: 'shape', type: 'archimate-relation', id: 'shape:c', parentId: 'page:p', x: 0, y: 0, meta: {}, props: { relType: 'Connection', points: [] } },
		{ typeName: 'binding', type: 'archimate-rel', id: 'binding:cs', fromId: 'shape:c', toId: 'shape:n', props: { terminal: 'start' } },
		{ typeName: 'binding', type: 'archimate-rel', id: 'binding:ce', fromId: 'shape:c', toId: 'shape:a', props: { terminal: 'end' } },
	]
	const { xml, counts } = toExchange(records)
	assert.equal(counts.elements, 1, 'notatet er ikke et element i modellen')
	assert.match(xml, /xsi:type="Label">\s*<label>Husk &amp; sjekk<\/label>/)
	assert.match(xml, /<connection [^>]*xsi:type="Line" source="n-n" target="n-a">/)
	const [{ shapes, bindings }] = fromExchange(xml).pages
	const note = shapes.find((s) => s.props.elementType === 'Note')
	assert.equal(note.props.name, 'Husk & sjekk')
	const conn = shapes.find((s) => s.props.relType === 'Connection')
	assert.ok(conn)
	assert.deepEqual(bindings.filter((b) => b.fromId === conn.id).map((b) => b.toId).sort(), [note.id, 'shape:n-a'].sort())
})
