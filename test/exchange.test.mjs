import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import { readRecords } from '../scripts/lib/tldrawFile.mjs'
import { toExchange, ncname } from '../src/convert/exchangeExport.js'
import { fromExchange } from '../src/convert/exchangeImport.js'
import { exportType, importType, lossyExport } from '../src/convert/exchangeTypes.js'
import { parseXml, kids, kid, attr } from '../src/convert/xml.js'

const GALLERY = fileURLToPath(new URL('../examples/alle-elementer.tldraw', import.meta.url))

test('typer: v4 til 3.1 og tilbake etter E.4', () => {
	assert.equal(exportType('Process', 'application'), 'ApplicationProcess')
	assert.equal(exportType('Event', 'implementation'), 'ImplementationEvent')
	assert.equal(exportType('Role', 'business'), 'BusinessRole')
	assert.equal(exportType('CourseofAction', 'strategy'), 'CourseOfAction')
	assert.deepEqual(importType('TechnologyService'), { type: 'Service', layer: 'technology' })
	assert.equal(importType('Constraint').type, 'Requirement')
	assert.equal(importType('BusinessInteraction').type, 'Process')
	assert.equal(importType('Ukjent'), null)
	assert.equal(lossyExport('Process', 'business'), false)
	assert.equal(lossyExport('Role', 'technology'), true)
})

test('xml: entiteter, CDATA, prefiks og selvlukkende', () => {
	const doc = parseXml('<?xml version="1.0"?><!-- k --><a:m xmlns:a="x" xsi:type="T"><n v=\'1 &amp; 2\'/><t><![CDATA[<b>]]> &lt;&#65;</t></a:m>')
	assert.equal(doc.name, 'm')
	assert.equal(attr(doc, 'type'), 'T')
	assert.equal(kid(doc, 'n').attrs.v, '1 & 2')
	assert.equal(kid(doc, 't').text, '<b> <A')
	assert.throws(() => parseXml('<a><b></a>'))
})

test('ncname gir gyldige xs:ID', () => {
	assert.equal(ncname('id-abc'), 'id-abc')
	assert.equal(ncname('3x:y'), 'id-3x_y')
})

test('rundtur: eksport, import og ny eksport gir samme modell', async () => {
	const first = toExchange(await readRecords(GALLERY), { name: 'Galleri' })
	const imported = fromExchange(first.xml)
	const records = imported.pages.flatMap((p) => [{ typeName: 'page', index: p.page.id, ...p.page }, ...p.shapes.map((s) => ({ typeName: 'shape', ...s })), ...p.bindings.map((b) => ({ typeName: 'binding', ...b }))])
	const second = toExchange(records, { name: 'Galleri' })
	const model = (xml) => {
		const m = parseXml(xml)
		const els = kids(kid(m, 'elements'), 'element').map((e) => `${attr(e, 'identifier')} ${attr(e, 'type')} ${kid(e, 'name')?.text}`).sort()
		const rels = kids(kid(m, 'relationships'), 'relationship').map((r) => Object.entries(r.attrs).sort().join(' ')).sort()
		return { els, rels }
	}
	assert.deepEqual(model(second.xml), model(first.xml))
	assert.equal(imported.counts.views, 3)
})

test('import av v3-modell: fjernede typer, nesting og linjer', () => {
	const xml = `<?xml version="1.0" encoding="UTF-8"?>
<model xmlns="http://www.opengroup.org/xsd/archimate/3.0/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" identifier="m">
  <name xml:lang="en">Test</name>
  <elements>
    <element identifier="a" xsi:type="ApplicationComponent"><name>CRM</name></element>
    <element identifier="f" xsi:type="ApplicationFunction"><name>Kunder</name></element>
    <element identifier="c" xsi:type="Constraint"><name>Krav</name></element>
    <element identifier="o" xsi:type="DataObject"><name>Kunde</name></element>
    <element identifier="x" xsi:type="BusinessActor"><name>Utenfor view</name></element>
  </elements>
  <relationships>
    <relationship identifier="r1" source="a" target="f" xsi:type="Assignment"/>
    <relationship identifier="r2" source="f" target="o" xsi:type="Access" accessType="Read"><name>Leser</name></relationship>
    <relationship identifier="r3" source="a" target="c" xsi:type="Realization"/>
  </relationships>
  <views><diagrams><view identifier="v1" xsi:type="Diagram"><name>Oversikt</name>
    <node identifier="na" x="10" y="10" w="300" h="200" xsi:type="Element" elementRef="a">
      <node identifier="nf" x="30" y="50" w="120" h="55" xsi:type="Element" elementRef="f"/>
    </node>
    <node identifier="no" x="400" y="50" w="120" h="55" xsi:type="Element" elementRef="o"/>
    <node identifier="nc" x="400" y="200" w="120" h="55" xsi:type="Element" elementRef="c"/>
    <node identifier="lbl" x="0" y="300" w="100" h="20" xsi:type="Label"/>
    <connection identifier="c1" source="na" target="nf" xsi:type="Relationship" relationshipRef="r1"/>
    <connection identifier="c2" source="nf" target="no" xsi:type="Relationship" relationshipRef="r2"><bendpoint x="200" y="80"/></connection>
  </view></diagrams></views>
</model>`
	const { pages, report } = fromExchange(xml)
	const [{ page, shapes, bindings }] = pages
	assert.equal(page.name, 'Oversikt')
	const byId = new Map(shapes.map((s) => [s.id, s]))
	const child = byId.get('shape:nf')
	assert.equal(child.parentId, 'shape:na')
	assert.deepEqual([child.x, child.y], [20, 40])
	assert.deepEqual(child.meta.nesting, { relType: 'Assignment', relationshipId: 'r1' })
	assert.equal(child.props.elementType, 'Function')
	assert.equal(child.props.layer, 'application')
	assert.equal(byId.get('shape:nc').props.elementType, 'Requirement')
	assert.ok(!byId.has('shape:c1'), 'nesting-relasjonen tegnes ikke som linje')
	assert.equal(byId.get('shape:c2').props.accessType, 'read')
	assert.equal(byId.get('shape:c2').props.name, 'Leser')
	const again = toExchange(shapes.map((s) => ({ typeName: 'shape', ...s })).concat(bindings.map((b) => ({ typeName: 'binding', ...b })), [{ typeName: 'page', ...page, index: 'a1' }]))
	assert.match(again.xml, /<relationship[^>]*identifier="r2"[^>]*>\s*<name>Leser<\/name>/)
	assert.equal(bindings.length, 2)
	const text = report.map((r) => r.message).join('\n')
	assert.match(text, /Constraint er fjernet/)
	assert.equal(byId.get('shape:lbl').props.elementType, 'Note', 'Label-noder blir notater')
	assert.match(text, /1 elementer og 1 relasjoner finnes bare i modellen/)
})
