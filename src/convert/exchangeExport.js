// Eksport av tldraw-poster til Open Group Exchange Format 3.1 (XML med modell og views).
// Hver side blir ett view. Elementer som deler meta.elementId, blir ett modellelement.
// Nesting (meta.nesting) blir en relasjon i modellen og et nestet node i viewet, uten linje.
import { indexRecords, pagePosition, pageOf } from '../board/model/records.js'
import { fillFor } from '../board/model/elements.js'
import { NOTE_FILL } from '../board/model/note.js'
import { REL_LETTER } from '../board/model/validate.js'
import { escape } from './xml.js'
import { exportType, lossyExport, ACCESS_EXPORT } from './exchangeTypes.js'

export const NS = 'http://www.opengroup.org/xsd/archimate/3.0/'
const SCHEMA = 'http://www.opengroup.org/xsd/archimate/3.1/archimate3_Diagram.xsd'
// Egenskaper som bevarer v4-type og lag når 3.1-typen alene ikke gjør det.
export const PROP_TYPE = 'ArchiMate 4 type'
export const PROP_LAYER = 'ArchiMate 4 layer'
// Exchange 3.1 har ikke multiplicity: lagres som egenskaper på relasjonen.
export const PROP_SOURCE_MULT = 'ArchiMate 4 source multiplicity'
export const PROP_TARGET_MULT = 'ArchiMate 4 target multiplicity'
const MARGIN = 20

/** Gyldig xs:ID (NCName): bokstaver, tall, _ - og . og ikke tall eller - først. */
export function ncname(s) {
	const clean = String(s).replace(/[^A-Za-z0-9_.-]/g, '_')
	return /^[A-Za-z_]/.test(clean) ? clean : `id-${clean}`
}

const elementId = (s) => ncname(s.meta?.elementId ?? `id-${s.id.slice(6)}`)
const relationshipId = (s) => ncname(s.meta?.relationshipId ?? `id-${s.id.slice(6)}`)

/** Samler modellen: elementer, relasjoner (også fra nesting) og egenskapsdefinisjoner. */
function collectModel(idx, report) {
	const elements = new Map()
	for (const s of idx.elements) {
		const id = elementId(s)
		if (elements.has(id)) continue
		const { elementType: type, layer, name } = s.props
		const props = [...(s.meta?.properties ?? [])]
		if (lossyExport(type, layer)) props.push({ name: PROP_TYPE, value: type }, { name: PROP_LAYER, value: layer })
		elements.set(id, { id, xsiType: exportType(type, layer), name, doc: s.meta?.documentation, props })
	}
	const relationships = new Map()
	for (const r of idx.relations) {
		const { source, target } = idx.ends.get(r.id) ?? {}
		if (!source || !target) {
			report.push({ severity: 'warning', message: `Relasjon ${r.id} mangler kilde eller mål og er ikke eksportert` })
			continue
		}
		const id = relationshipId(r)
		if (relationships.has(id) || !(r.props.relType in REL_LETTER)) continue
		const p = r.props
		const extra = {}
		if (p.relType === 'Access') extra.accessType = ACCESS_EXPORT[p.accessType] ?? 'Write'
		if (p.relType === 'Influence' && p.strength) extra.modifier = p.strength
		if (p.relType === 'Association' && p.directed) extra.isDirected = 'true'
		relationships.set(id, { id, xsiType: p.relType, source: elementId(source), target: elementId(target), extra, name: p.name || r.meta?.name || undefined, doc: r.meta?.documentation, props: [...(r.meta?.properties ?? []), ...(p.sourceMult ? [{ name: PROP_SOURCE_MULT, value: p.sourceMult }] : []), ...(p.targetMult ? [{ name: PROP_TARGET_MULT, value: p.targetMult }] : [])] })
	}
	for (const child of idx.elements) {
		const parent = idx.shapes.get(child.parentId)
		const nesting = child.meta?.nesting
		if (!nesting?.relType || parent?.type !== child.type) continue
		const id = ncname(nesting.relationshipId ?? `id-nest-${child.id.slice(6)}`)
		if (!relationships.has(id)) relationships.set(id, { id, xsiType: nesting.relType, source: elementId(parent), target: elementId(child), extra: {}, props: [] })
	}
	const propNames = [...new Set([...elements.values(), ...relationships.values()].flatMap((c) => c.props.map((p) => p.name)))]
	const propDefs = new Map(propNames.map((name, i) => [name, `propdef-${i + 1}`]))
	return { elements, relationships, propDefs }
}

const lines = []
const out = (depth, s) => lines.push('  '.repeat(depth) + s)

function writeConcept(depth, tag, c, attrs, propDefs) {
	const head = `<${tag} identifier="${c.id}" ${attrs}xsi:type="${c.xsiType}"`
	const body = []
	if (c.name || tag === 'element') body.push(`<name>${escape(c.name ?? '')}</name>`)
	if (c.doc) body.push(`<documentation>${escape(c.doc)}</documentation>`)
	if (c.props.length) {
		body.push('<properties>')
		for (const p of c.props) body.push(`  <property propertyDefinitionRef="${propDefs.get(p.name)}"><value>${escape(p.value)}</value></property>`)
		body.push('</properties>')
	}
	if (!body.length) return out(depth, `${head}/>`)
	out(depth, `${head}>`)
	body.forEach((b) => out(depth + 1, b))
	out(depth, `</${tag}>`)
}

const rgb = (hex) => {
	const h = hex.replace('#', '')
	const f = h.length === 3 ? [...h].map((c) => c + c).join('') : h
	return `r="${parseInt(f.slice(0, 2), 16)}" g="${parseInt(f.slice(2, 4), 16)}" b="${parseInt(f.slice(4, 6), 16)}"`
}

function writeNode(depth, idx, s, shift) {
	const at = pagePosition(idx.shapes, s)
	const { w, h, elementType, layer } = s.props
	const fill = fillFor(elementType, layer)
	const attrs = `identifier="${ncname(`n-${s.id.slice(6)}`)}" x="${Math.round(at.x + shift.x)}" y="${Math.round(at.y + shift.y)}" w="${Math.max(1, Math.round(w))}" h="${Math.max(1, Math.round(h))}"`
	out(depth, `<node ${attrs} xsi:type="Element" elementRef="${elementId(s)}">`)
	out(depth + 1, `<style><fillColor ${fill === 'none' ? 'r="255" g="255" b="255" a="0"' : rgb(fill)}/><lineColor r="0" g="0" b="0"/></style>`)
	for (const c of idx.elements.filter((k) => k.parentId === s.id)) writeNode(depth + 1, idx, c, shift)
	out(depth, '</node>')
}

// Notat (model/note.js) som Label-node: bare i viewet, ikke i modellen.
function writeNote(depth, idx, s, shift) {
	const at = pagePosition(idx.shapes, s)
	const { w, h, name } = s.props
	out(depth, `<node identifier="${ncname(`n-${s.id.slice(6)}`)}" x="${Math.round(at.x + shift.x)}" y="${Math.round(at.y + shift.y)}" w="${Math.max(1, Math.round(w))}" h="${Math.max(1, Math.round(h))}" xsi:type="Label">`)
	out(depth + 1, `<label>${escape(name ?? '')}</label>`)
	out(depth + 1, `<style><fillColor ${rgb(NOTE_FILL)}/><lineColor r="0" g="0" b="0"/></style>`)
	out(depth, '</node>')
}

function writeView(depth, idx, page) {
	const top = idx.elements.filter((s) => s.parentId === page.id)
	const notes = idx.notes.filter((s) => pageOf(idx.shapes, s) === page.id)
	if (!top.length && !notes.length) return
	const onPage = [...idx.elements, ...idx.notes].filter((s) => pageOf(idx.shapes, s) === page.id)
	const pos = onPage.map((s) => pagePosition(idx.shapes, s))
	const shift = { x: Math.max(0, MARGIN - Math.min(...pos.map((p) => p.x))), y: Math.max(0, MARGIN - Math.min(...pos.map((p) => p.y))) }
	out(depth, `<view identifier="${ncname(`view-${page.id.slice(5)}`)}" xsi:type="Diagram">`)
	out(depth + 1, `<name>${escape(page.name)}</name>`)
	for (const s of top) writeNode(depth + 1, idx, s, shift)
	for (const s of notes) writeNote(depth + 1, idx, s, shift)
	for (const r of idx.relations.filter((x) => x.parentId === page.id)) {
		const { source, target } = idx.ends.get(r.id) ?? {}
		if (!source || !target || !(r.props.relType in REL_LETTER)) continue
		const node = (s) => ncname(`n-${s.id.slice(6)}`)
		out(depth + 1, `<connection identifier="${ncname(`c-${r.id.slice(6)}`)}" xsi:type="Relationship" relationshipRef="${relationshipId(r)}" source="${node(source)}" target="${node(target)}">`)
		out(depth + 2, '<style><lineColor r="0" g="0" b="0"/></style>')
		const o = pagePosition(idx.shapes, r)
		for (const p of (r.props.points ?? []).slice(1, -1)) out(depth + 2, `<bendpoint x="${Math.round(o.x + p.x + shift.x)}" y="${Math.round(o.y + p.y + shift.y)}"/>`)
		out(depth + 1, '</connection>')
	}
	for (const c of idx.connections.filter((x) => x.parentId === page.id)) {
		const { source, target } = idx.ends.get(c.id) ?? {}
		if (!source || !target) continue
		const node = (s) => ncname(`n-${s.id.slice(6)}`)
		out(depth + 1, `<connection identifier="${ncname(`c-${c.id.slice(6)}`)}" xsi:type="Line" source="${node(source)}" target="${node(target)}">`)
		out(depth + 2, '<style><lineColor r="0" g="0" b="0"/></style>')
		out(depth + 1, '</connection>')
	}
	out(depth, '</view>')
}

/**
 * @param records poster fra fil eller store
 * @returns {{xml: string, report: [{severity, message}], counts}}
 */
export function toExchange(records, { name = 'Model', identifier = 'model' } = {}) {
	const idx = indexRecords(records)
	const report = []
	const { elements, relationships, propDefs } = collectModel(idx, report)
	lines.length = 0
	out(0, '<?xml version="1.0" encoding="UTF-8"?>')
	out(0, `<model xmlns="${NS}" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:schemaLocation="${NS} ${SCHEMA}" identifier="${ncname(identifier)}">`)
	out(1, `<name>${escape(name)}</name>`)
	out(1, '<elements>')
	for (const e of elements.values()) writeConcept(2, 'element', e, '', propDefs)
	out(1, '</elements>')
	if (relationships.size) {
		out(1, '<relationships>')
		for (const r of relationships.values()) {
			const extra = Object.entries(r.extra).map(([k, v]) => `${k}="${escape(v)}" `).join('')
			writeConcept(2, 'relationship', r, `source="${r.source}" target="${r.target}" ${extra}`, propDefs)
		}
		out(1, '</relationships>')
	}
	if (propDefs.size) {
		out(1, '<propertyDefinitions>')
		for (const [pname, id] of propDefs) out(2, `<propertyDefinition identifier="${id}" type="string"><name>${escape(pname)}</name></propertyDefinition>`)
		out(1, '</propertyDefinitions>')
	}
	out(1, '<views>')
	out(2, '<diagrams>')
	for (const page of idx.pages) writeView(3, idx, page)
	out(2, '</diagrams>')
	out(1, '</views>')
	out(0, '</model>')
	const other = [...idx.shapes.values()].filter((s) => s.type !== 'archimate-element' && s.type !== 'archimate-relation').length
	if (other) report.push({ severity: 'info', message: `${other} andre shapes (tekst, notater, tegninger) er ikke med i eksporten` })
	return { xml: lines.join('\n') + '\n', report, counts: { elements: elements.size, relationships: relationships.size } }
}
