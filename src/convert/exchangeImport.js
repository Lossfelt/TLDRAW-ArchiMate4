// Import av Open Group Exchange Format (3.0/3.1/3.2) til tldraw-poster for dette biblioteket.
// Hvert view blir en side. v3-typer gjøres om til v4 etter Appendix E.4 (se exchangeTypes.js).
// Resultatet er delvise poster (pages, shapes, bindings) som opprettes i et board med
// editor.createPage/createShapes/createBindings; manglende props fylles med standardverdier.
import { parseXml, kids, kid, attr } from './xml.js'
import { importType, ACCESS_IMPORT } from './exchangeTypes.js'
import { PROP_TYPE, PROP_LAYER, PROP_SOURCE_MULT, PROP_TARGET_MULT } from './exchangeExport.js'
import { REL_LETTER, checkRelation } from '../board/model/validate.js'
import { nestingChoices } from '../board/model/nesting.js'
import { isJunction } from '../board/model/junction.js'
import { INFLUENCE_STRENGTHS } from '../board/model/notation.js'
import TABLE from '../board/model/relationships.js'

const JUNCTION = 18
const text = (node, name) => kid(node, name)?.text.trim() || undefined

function readProperties(node, defs) {
	return kids(kid(node, 'properties'), 'property').map((p) => ({ name: defs.get(attr(p, 'propertyDefinitionRef')) ?? '?', value: text(p, 'value') ?? '' }))
}

function readElements(model, defs, report) {
	const elements = new Map()
	for (const n of kids(kid(model, 'elements'), 'element')) {
		const id = attr(n, 'identifier')
		const xsiType = attr(n, 'type')
		const props = readProperties(n, defs)
		const keep = props.filter((p) => p.name !== PROP_TYPE && p.name !== PROP_LAYER)
		const savedType = props.find((p) => p.name === PROP_TYPE)?.value
		const savedLayer = props.find((p) => p.name === PROP_LAYER)?.value
		const mapped = importType(savedType ?? xsiType)
		if (!mapped) {
			report.push({ severity: 'warning', message: `Elementet ${id} har ukjent type ${xsiType} og er hoppet over` })
			continue
		}
		if (mapped.note) report.push({ severity: 'info', message: `${text(n, 'name') ?? id}: ${mapped.note}` })
		elements.set(id, { id, type: mapped.type, layer: savedLayer ?? mapped.layer, name: text(n, 'name') ?? '', doc: text(n, 'documentation'), props: keep })
	}
	return elements
}

function readRelationships(model, defs, elements, report) {
	const rels = new Map()
	for (const n of kids(kid(model, 'relationships'), 'relationship')) {
		const id = attr(n, 'identifier')
		const relType = attr(n, 'type')
		const source = attr(n, 'source')
		const target = attr(n, 'target')
		if (!(relType in REL_LETTER)) {
			report.push({ severity: 'warning', message: `Relasjonen ${id} har ukjent type ${relType} og er hoppet over` })
			continue
		}
		if (!elements.has(source) || !elements.has(target)) {
			report.push({ severity: 'warning', message: `Relasjonen ${id} (${relType}) går til en relasjon eller et ukjent element og er hoppet over` })
			continue
		}
		const modifier = attr(n, 'modifier')
		const strength = modifier && INFLUENCE_STRENGTHS.includes(modifier) ? modifier : ''
		if (modifier && !strength) report.push({ severity: 'info', message: `Influence ${id}: styrken «${modifier}» støttes ikke og er utelatt` })
		rels.set(id, {
			id, relType, source, target, strength,
			accessType: ACCESS_IMPORT[attr(n, 'accessType') ?? 'Access'] ?? 'access',
			directed: attr(n, 'isDirected') === 'true',
			name: text(n, 'name'), doc: text(n, 'documentation'), ...multiplicities(readProperties(n, defs)),
		})
		const s = elements.get(source).type
		const t = elements.get(target).type
		if (!isJunction(s) && !isJunction(t) && checkRelation(TABLE, s, relType, t).status === 'invalid') {
			report.push({ severity: 'warning', message: `${s} ${relType} ${t} (${id}) er ikke tillatt i ArchiMate 4. E.4 foreslår å erstatte den med en association` })
		}
	}
	return rels
}

/** Fjerner tomme felt, så metadata ikke fylles med undefined. */
const compact = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && !(Array.isArray(v) && !v.length)))

/** Relasjonen fra forelder til barn som nestingen best uttrykker (B.5-gyldig, vanligste type først). */
function nestingFor(rels, parent, child) {
	const candidates = [...rels.values()].filter((r) => r.source === parent.id && r.target === child.id)
	const order = nestingChoices(TABLE, parent.type, [child.type]).map((c) => c.relType)
	return order.map((t) => candidates.find((r) => r.relType === t)).find(Boolean)
}

function readView(view, ctx) {
	const pageId = `page:${attr(view, 'identifier')}`
	const shapes = []
	const bindings = []
	const shapeOf = new Map() // node-id -> { shapeId, element, abs }
	const nested = new Set() // relasjoner som vises som nesting i dette viewet
	const walk = (node, parent) => {
		const kind = attr(node, 'type')
		const abs = { x: Number(attr(node, 'x') ?? 0), y: Number(attr(node, 'y') ?? 0) }
		if (kind === 'Label') {
			const id = `shape:${attr(node, 'identifier')}`
			shapes.push({
				id, type: 'archimate-element', parentId: pageId, x: abs.x, y: abs.y,
				props: { elementType: 'Note', layer: 'common', name: text(node, 'label') ?? '', w: Number(attr(node, 'w') ?? 180), h: Number(attr(node, 'h') ?? 80) },
				meta: { archimateType: 'Note' },
			})
			shapeOf.set(attr(node, 'identifier'), { shapeId: id, note: true, abs })
			for (const c of kids(node, 'node')) walk(c, parent)
			return
		}
		const element = kind === 'Element' ? ctx.elements.get(attr(node, 'elementRef')) : null
		if (!element) {
			ctx.skipped.add(kind === 'Element' ? 'Element-noder uten kjent element' : `${kind}-noder`)
			for (const c of kids(node, 'node')) walk(c, parent)
			return
		}
		const id = `shape:${attr(node, 'identifier')}`
		let w = Number(attr(node, 'w') ?? 120)
		let h = Number(attr(node, 'h') ?? 55)
		if (isJunction(element.type)) {
			abs.x += (w - JUNCTION) / 2
			abs.y += (h - JUNCTION) / 2
			w = h = JUNCTION
		}
		const meta = compact({ archimateType: element.type, elementId: element.id, layer: element.layer, documentation: element.doc, properties: element.props })
		if (parent) {
			const rel = nestingFor(ctx.rels, parent.element, element)
			if (rel) nested.add(rel.id)
			else ctx.report.push({ severity: 'warning', message: `${element.name || element.type} ligger i ${parent.element.name || parent.element.type} uten en relasjon som kan brukes som nesting` })
			meta.nesting = rel ? { relType: rel.relType, relationshipId: rel.id } : null
		}
		shapes.push({
			id, type: 'archimate-element', parentId: parent?.shapeId ?? pageId,
			x: abs.x - (parent?.abs.x ?? 0), y: abs.y - (parent?.abs.y ?? 0),
			props: { elementType: element.type, layer: element.layer, name: element.name, w, h },
			meta,
		})
		const entry = { shapeId: id, element, abs }
		shapeOf.set(attr(node, 'identifier'), entry)
		ctx.usedElements.add(element.id)
		for (const c of kids(node, 'node')) walk(c, entry)
	}
	for (const n of kids(view, 'node')) walk(n, null)

	for (const c of kids(view, 'connection')) {
		const rel = attr(c, 'type') === 'Relationship' ? ctx.rels.get(attr(c, 'relationshipRef')) : null
		const s = shapeOf.get(attr(c, 'source'))
		const t = shapeOf.get(attr(c, 'target'))
		if (attr(c, 'type') === 'Line' && s && t && (s.note || t.note)) {
			const id = `shape:${attr(c, 'identifier')}`
			shapes.push({ id, type: 'archimate-relation', parentId: pageId, x: 0, y: 0, props: { relType: 'Association' }, meta: { relType: 'Association' } })
			for (const [terminal, end] of [['start', s], ['end', t]]) {
				bindings.push({ id: `binding:${attr(c, 'identifier')}-${terminal}`, type: 'archimate-rel', fromId: id, toId: end.shapeId, props: { terminal } })
			}
			continue
		}
		if (!rel || !s || !t) {
			ctx.skipped.add(rel ? 'linjer til andre linjer' : `${attr(c, 'type')}-linjer`)
			continue
		}
		ctx.usedRels.add(rel.id)
		if (nested.has(rel.id)) continue // vises allerede som nesting
		const id = `shape:${attr(c, 'identifier')}`
		shapes.push({
			id, type: 'archimate-relation', parentId: pageId, x: 0, y: 0,
			props: { relType: rel.relType, accessType: rel.accessType, strength: rel.strength, directed: rel.directed, name: rel.name ?? '', sourceMult: rel.sourceMult, targetMult: rel.targetMult },
			meta: compact({ relType: rel.relType, relationshipId: rel.id, documentation: rel.doc, properties: rel.props }),
		})
		for (const [terminal, end] of [['start', s], ['end', t]]) {
			bindings.push({ id: `binding:${attr(c, 'identifier')}-${terminal}`, type: 'archimate-rel', fromId: id, toId: end.shapeId, props: { terminal } })
		}
	}
	for (const r of nested) ctx.usedRels.add(r)
	return { page: { id: pageId, name: text(view, 'name') ?? attr(view, 'identifier') }, shapes, bindings }
}

/**
 * @param xml innholdet i en Exchange Format-fil
 * @returns {{name, pages: [{page, shapes, bindings}], report: [{severity, message}], counts}}
 */
/** Multiplicity fra egenskapene (se exchangeExport.js), som fjernes fra listen. */
function multiplicities(props) {
	const get = (name) => props.find((p) => p.name === name)?.value ?? ''
	return {
		sourceMult: get(PROP_SOURCE_MULT), targetMult: get(PROP_TARGET_MULT),
		props: props.filter((p) => p.name !== PROP_SOURCE_MULT && p.name !== PROP_TARGET_MULT),
	}
}

export function fromExchange(xml) {
	const model = parseXml(xml)
	if (model.name !== 'model') throw new Error(`Forventet <model>, fant <${model.name}>`)
	const report = []
	const defs = new Map(kids(kid(model, 'propertyDefinitions'), 'propertyDefinition').map((d) => [attr(d, 'identifier'), text(d, 'name')]))
	const elements = readElements(model, defs, report)
	const rels = readRelationships(model, defs, elements, report)
	const ctx = { elements, rels, report, skipped: new Set(), usedElements: new Set(), usedRels: new Set() }
	const views = kids(kid(model, 'views'), 'diagrams').flatMap((d) => kids(d, 'view'))
	const pages = views.map((v) => readView(v, ctx))
	for (const s of ctx.skipped) report.push({ severity: 'info', message: `Hoppet over ${s} (ikke støttet)` })
	const loneEls = [...elements.keys()].filter((id) => !ctx.usedElements.has(id)).length
	const loneRels = [...rels.keys()].filter((id) => !ctx.usedRels.has(id)).length
	if (loneEls || loneRels) report.push({ severity: 'warning', message: `${loneEls} elementer og ${loneRels} relasjoner finnes bare i modellen, ikke i noe view, og er ikke importert` })
	return { name: text(model, 'name') ?? 'Importert modell', pages, report, counts: { elements: elements.size, relationships: rels.size, views: pages.length } }
}
