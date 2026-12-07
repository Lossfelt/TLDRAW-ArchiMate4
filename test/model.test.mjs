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

test('alle 42 elementtyper er med, med omriss og ikon som finnes', async () => {
	const { OUTLINE_KINDS, outlinePath } = await import('../src/board/model/outlines.js')
	const { DOMAINS } = await import('../src/board/model/elements.js')
	assert.equal(Object.keys(ELEMENT_TYPES).length, 42)
	assert.deepEqual(Object.keys(ELEMENT_TYPES).sort(), Object.keys(TABLE).sort())
	const domains = new Set(DOMAINS.map(([d]) => d))
	// icons.js importerer react, som ikke er installert: les nøklene fra kildeteksten.
	const iconSrc = readFileSync(new URL('../src/board/shapes/icons.js', import.meta.url), 'utf8')
	const iconKeys = new Set([...iconSrc.matchAll(/^\s+(\w+): [[\w]/gm)].map((m) => m[1]))
	for (const [type, def] of Object.entries(ELEMENT_TYPES)) {
		assert.ok(domains.has(def.domain), `${type}: ukjent domene`)
		assert.ok(OUTLINE_KINDS.includes(def.outline), `${type}: ukjent omriss`)
		assert.ok(def.icon === null || iconKeys.has(def.icon), `${type}: mangler ikon ${def.icon}`)
		assert.ok(LAYER_FILL[defaultLayer(type)], `${type}: lag uten farge`)
		assert.match(outlinePath(def.outline, 160, 70), /^M[\d. ]+.*Z$/, type)
	}
})

test('notationFor gir riktige hoder for access-varianter og rettet association', async () => {
	const { notationFor } = await import('../src/board/model/notation.js')
	assert.deepEqual([notationFor('Access', { accessType: 'write' }).start, notationFor('Access', { accessType: 'write' }).end], [null, 'arrowOpenSmall'])
	assert.deepEqual([notationFor('Access', { accessType: 'read' }).start, notationFor('Access', { accessType: 'read' }).end], ['arrowOpenSmall', null])
	assert.ok(notationFor('Access', { accessType: 'readwrite' }).start && notationFor('Access', { accessType: 'readwrite' }).end)
	assert.ok(!notationFor('Access', { accessType: 'access' }).start && !notationFor('Access', { accessType: 'access' }).end)
	assert.equal(notationFor('Influence', { strength: '++' }).label, '++')
	assert.equal(notationFor('Association', { directed: true }).end, 'halfArrow')
	assert.equal(notationFor('Association').end, null)
})

test('alle elementtyper, junctions og relasjonstyper har beskrivelse', async () => {
	const { ELEMENT_INFO, RELATION_INFO } = await import('../src/board/model/descriptions.js')
	const { JUNCTION_TYPES } = await import('../src/board/model/junction.js')
	for (const t of [...Object.keys(ELEMENT_TYPES), ...Object.keys(JUNCTION_TYPES)]) assert.ok(ELEMENT_INFO[t]?.length > 20, t)
	for (const t of RELATION_TYPES) assert.ok(RELATION_INFO[t]?.length > 20, t)
})

test('fanen på Grouping vokser med navnet', async () => {
	const { groupingTab } = await import('../src/board/model/outlines.js')
	assert.deepEqual(groupingTab(400, 200, 'Grouping'), { tw: 140, th: 20 })
	const wide = groupingTab(400, 200, 'Integrasjonsplattform for lab og fagsystemer')
	assert.ok(wide.tw > 300 && wide.tw <= 400 && wide.th === 20)
	const tall = groupingTab(200, 200, 'Integrasjonsplattform for lab og fagsystemer')
	assert.ok(tall.tw === 200 && tall.th > 30)
	assert.equal(groupingTab(200, 30, 'a '.repeat(200)).th, 30)
})
