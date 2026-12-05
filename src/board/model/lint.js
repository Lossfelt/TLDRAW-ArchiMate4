// Lint av en hel tldraw-side eller fil: tar store-poster (shapes, bindings, pages) og
// gir funn. Ren logikk, så den kan brukes både fra CLI (scripts/lint.mjs) og i boardet
// (editor.store.allRecords()).
import { checkRelation, REL_LETTER } from './validate.js'
import { typeDef } from './elements.js'
import { isJunction, junctionStatus } from './junction.js'
import { nestingStatus } from './nesting.js'

// Samme verdier som ELEMENT_SHAPE, RELATION_SHAPE og REL_BINDING i shapes/ (som importerer tldraw).
const ELEMENT = 'archimate-element'
const RELATION = 'archimate-relation'
const BINDING = 'archimate-rel'

export const SEVERITIES = ['error', 'warning', 'info']

/** Kort navn til meldinger: «Kundemodul (ApplicationComponent)». */
const label = (s) => {
	const name = s.props.name?.replace(/\s+/g, ' ').trim()
	return name ? `«${name}» (${s.props.elementType})` : s.props.elementType
}

/** Side for en shape, også når den ligger nestet i en annen shape. */
function pageOf(shapes, s) {
	let p = s
	while (p && !p.parentId.startsWith('page:')) p = shapes.get(p.parentId)
	return p?.parentId ?? null
}

/** Endene til hver relasjon: Map relId -> {source, target} (shapes, eller undefined). */
function relationEnds(shapes, bindings) {
	const ends = new Map()
	for (const b of bindings) {
		if (b.type !== BINDING) continue
		const e = ends.get(b.fromId) ?? {}
		e[b.props.terminal === 'start' ? 'source' : 'target'] = shapes.get(b.toId)
		ends.set(b.fromId, e)
	}
	return ends
}

/**
 * @param table B.5-tabellen
 * @param records alle poster fra fila eller storen
 * @returns [{severity, code, message, shapeId, pageId}]
 */
export function lintRecords(table, records) {
	const shapes = new Map(records.filter((r) => r.typeName === 'shape').map((r) => [r.id, r]))
	const bindings = records.filter((r) => r.typeName === 'binding')
	const elements = [...shapes.values()].filter((s) => s.type === ELEMENT)
	const relations = [...shapes.values()].filter((s) => s.type === RELATION)
	const ends = relationEnds(shapes, bindings)
	const out = []
	const add = (severity, code, shape, message) => out.push({ severity, code, message, shapeId: shape.id, pageId: pageOf(shapes, shape) })

	for (const e of elements) lintElement(table, shapes, e, add)

	// Graf per side for junction-kjedene.
	const graph = { nodes: new Map(elements.map((e) => [e.id, e.props.elementType])), rels: [] }
	const linked = []
	for (const r of relations) {
		const { source, target } = ends.get(r.id) ?? {}
		if (!source || !target) {
			add('error', 'dangling-relation', r, `${r.props.relType} mangler ${!source ? 'kilde' : 'mål'}`)
			continue
		}
		if (!(r.props.relType in REL_LETTER)) {
			add('error', 'unknown-relation-type', r, `Ukjent relasjonstype ${r.props.relType}`)
			continue
		}
		graph.rels.push({ id: r.id, source: source.id, target: target.id, relType: r.props.relType })
		linked.push({ r, source, target })
	}
	const viaJunction = junctionStatus(table, graph.nodes, graph.rels)
	for (const { r, source, target } of linked) lintRelation(table, r, source, target, viaJunction.get(r.id), add)

	lintBindings(shapes, bindings, add)
	lintJunctions(elements, graph.rels, add)
	lintDuplicates(linked, add)
	return out
}

function lintElement(table, shapes, e, add) {
	const type = e.props.elementType
	if (!typeDef(type)) return add('error', 'unknown-element', e, `Ukjent elementtype ${type}`)
	if (!isJunction(type) && !e.props.name?.trim()) add('warning', 'unnamed-element', e, `${type} uten navn`)
	const parent = shapes.get(e.parentId)
	const nesting = e.meta?.nesting
	if (parent?.type !== ELEMENT) {
		if (nesting) add('warning', 'stale-nesting', e, `${label(e)} har nesting-relasjon (${nesting.relType}), men ligger ikke i et element`)
		return
	}
	const status = nestingStatus(table, parent.props.elementType, type, nesting)
	if (status === 'missing') add('error', 'nesting-missing', e, `${label(e)} ligger i ${label(parent)} uten nesting-relasjon`)
	else if (status === 'invalid' || status === 'unknown') {
		add('error', 'nesting-invalid', e, `Nesting: ${parent.props.elementType} ${nesting.relType} ${type} er ikke tillatt`)
	} else if (status === 'derived') add('info', 'derived-nesting', e, `Nesting: ${parent.props.elementType} ${nesting.relType} ${type} er utledet`)
}

function lintRelation(table, r, source, target, junction, add) {
	const relType = r.props.relType
	if (junction) {
		// Én melding per junction-gruppe.
		if (junction.lead !== r.id) return
		if (junction.status === 'invalid') add('error', 'invalid-junction', r, `Junction-kjede: ${junction.reason}`)
		else if (junction.status === 'derived') add('info', 'derived-relation', r, `Junction-kjede med ${relType} er utledet`)
		return
	}
	const desc = `${label(source)} ${relType} ${label(target)}`
	const { status } = checkRelation(table, source.props.elementType, relType, target.props.elementType)
	if (status === 'invalid' || status === 'unknown') add('error', 'invalid-relation', r, `${desc} er ikke tillatt`)
	else if (status === 'derived') add('info', 'derived-relation', r, `${desc} er utledet`)
}

/** En junction skal ha minst én relasjon inn og én ut, og minst tre til sammen. */
function lintJunctions(elements, rels, add) {
	for (const j of elements.filter((e) => isJunction(e.props.elementType))) {
		const ins = rels.filter((r) => r.target === j.id).length
		const outs = rels.filter((r) => r.source === j.id).length
		if (!ins || !outs || ins + outs < 3) {
			add('warning', 'junction-incomplete', j, `${j.props.elementType} har ${ins} inn og ${outs} ut (trenger minst én av hver og tre til sammen)`)
		}
	}
}

/** Relasjonsbindinger som ikke går fra en relasjon til et element (rester etter sletting). */
function lintBindings(shapes, bindings, add) {
	for (const b of bindings) {
		if (b.type !== BINDING) continue
		const from = shapes.get(b.fromId)
		const to = shapes.get(b.toId)
		if (from?.type === RELATION && to?.type === ELEMENT) continue
		const shape = from ?? to
		if (shape) add('warning', 'orphan-binding', shape, `Relasjonsbinding ${b.id} går fra ${from?.type ?? 'ingenting'} til ${to?.type ?? 'ingenting'}`)
	}
}

/** Samme type mellom samme kilde og mål to ganger. */
function lintDuplicates(linked, add) {
	const seen = new Map()
	for (const { r, source, target } of linked) {
		const key = `${source.id}|${r.props.relType}|${target.id}`
		if (seen.has(key)) add('warning', 'duplicate-relation', r, `${label(source)} ${r.props.relType} ${label(target)} finnes fra før`)
		else seen.set(key, r.id)
	}
}
