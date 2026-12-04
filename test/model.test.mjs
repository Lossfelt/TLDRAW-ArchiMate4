import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import TABLE from '../src/board/model/relationships.js'
import { render } from '../scripts/build-data.mjs'
import { ELEMENT_TYPES, fillFor, defaultLayer, LAYER_FILL } from '../src/board/model/elements.js'
import { RELATION_TYPES } from '../src/board/model/notation.js'
import { REL_LETTER } from '../src/board/model/validate.js'
import { clipToBox } from '../src/board/model/geometry.js'

test('relationships.js er i synk med data/relationships.json', () => {
	const json = JSON.parse(readFileSync(new URL('../data/relationships.json', import.meta.url), 'utf8'))
	const js = readFileSync(new URL('../src/board/model/relationships.js', import.meta.url), 'utf8')
	assert.equal(js.replaceAll('\r\n', '\n'), render(json), 'Kjør npm run build:data')
})

test('alle elementtyper finnes i relasjonstabellen', () => {
	for (const t of Object.keys(ELEMENT_TYPES)) assert.ok(t in TABLE, t)
})

test('alle relasjonstyper har notasjon og bokstav', () => {
	assert.deepEqual([...RELATION_TYPES].sort(), Object.keys(REL_LETTER).sort())
})

test('Common-elementer får farge fra laget', () => {
	assert.equal(fillFor('Role', 'business'), LAYER_FILL.business)
	assert.equal(fillFor('Role', 'application'), LAYER_FILL.application)
	assert.equal(fillFor('Node', ''), LAYER_FILL.technology)
	assert.equal(defaultLayer('Service'), 'business')
})

test('clipToBox treffer kanten', () => {
	const box = { x: 0, y: 0, w: 100, h: 50 }
	assert.deepEqual(clipToBox(box, { x: 200, y: 25 }), { x: 100, y: 25 })
	assert.deepEqual(clipToBox(box, { x: 50, y: -100 }), { x: 50, y: 0 })
	assert.deepEqual(clipToBox(box, { x: 50, y: 25 }), { x: 50, y: 25 })
})
