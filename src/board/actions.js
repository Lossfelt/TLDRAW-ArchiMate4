// Handlinger som deles av palett, verktøy og koblingshåndtak.
import { createShapeId, createBindingId } from 'tldraw'
import { ELEMENT_SHAPE } from './shapes/elementShape.js'
import { RELATION_SHAPE, REL_BINDING, pageGraph } from './shapes/relationShape.js'
import { typeDef, defaultLayer } from './model/elements.js'
import { allowedRelations } from './model/validate.js'
import { isJunction, junctionChoices } from './model/junction.js'
import { isNote, noteChoices } from './model/note.js'
import TABLE from './model/relationships.js'
import { say, pendingNestAtom } from './state.js'
import { nestingChoices } from './model/nesting.js'

export const ELEMENT_SIZE = { w: 160, h: 70 }

/** Oppretter et element sentrert på `center` (sidekoordinater). Returnerer id. */
const GROUPING_SIZE = { w: 320, h: 200 }
const JUNCTION_SIZE = { w: 18, h: 18 }
const NOTE_SIZE = { w: 180, h: 80 }
export const sizeFor = (type) => (type === 'Grouping' ? GROUPING_SIZE : isJunction(type) ? JUNCTION_SIZE : isNote(type) ? NOTE_SIZE : ELEMENT_SIZE)

export function addElement(editor, elementType, center, layer = defaultLayer(elementType)) {
	const id = createShapeId()
	const size = sizeFor(elementType)
	editor.createShape({
		id,
		type: ELEMENT_SHAPE,
		x: center.x - size.w / 2,
		y: center.y - size.h / 2,
		props: { elementType, layer, name: '', ...size },
		meta: { archimateType: elementType, elementId: `id-${id.slice(6)}`, layer },
	})
	// Grouping skal ligge bak elementene den omslutter.
	if (elementType === 'Grouping') editor.sendToBack([id])
	say(`${typeDef(elementType)?.label ?? elementType} lagt til. Dobbeltklikk for å gi navn.`)
	return id
}

/** Oppretter relasjonen hvis den er gyldig etter B.5. Returnerer shape-id eller null. */
export function createRelation(editor, source, target, relType) {
	const s = source.props.elementType
	const t = target.props.elementType
	const choices = relationChoicesFor(editor, source, target)
	const status = choices.find((c) => c.relType === relType)?.status
	if (!status) {
		const ok = choices.map((r) => r.relType)
		say(`Ugyldig: ${s} ${relType} ${t}. Tillatt: ${ok.join(', ') || 'ingen'}`, 'error')
		return null
	}
	const id = createShapeId()
	editor.run(() => {
		editor.createShape({
			id,
			type: RELATION_SHAPE,
			x: 0,
			y: 0,
			props: { relType },
			meta: { relType, relationshipId: `id-${id.slice(6)}` },
		})
		editor.createBindings([
			{ id: createBindingId(), type: REL_BINDING, fromId: id, toId: source.id, props: { terminal: 'start' } },
			{ id: createBindingId(), type: REL_BINDING, fromId: id, toId: target.id, props: { terminal: 'end' } },
		])
	})
	say(`${s} ${relType} ${t} (${status === 'direct' ? 'direkte' : 'utledet'})`)
	return id
}

const ORDER = { direct: 0, derived: 1 }
const byStatus = (list) => list.sort((a, b) => ORDER[a.status] - ORDER[b.status])

/** Gyldige relasjoner fra kilde- til måltype, direkte først (uten junctions). */
export function relationChoices(sourceType, targetType) {
	return byStatus(allowedRelations(TABLE, sourceType, targetType))
}

/**
 * Gyldige relasjoner mellom to shapes; tar hensyn til junctions og det de allerede er koblet til.
 * `excludeId`: en relasjon som ikke skal telle med (den som skal endres).
 */
export function relationChoicesFor(editor, source, target, excludeId = null) {
	const s = source.props.elementType
	const t = target.props.elementType
	const notes = noteChoices(s, t)
	if (notes) return notes
	if (!isJunction(s) && !isJunction(t)) return relationChoices(s, t)
	const { nodes, rels } = pageGraph(editor)
	return byStatus(junctionChoices(TABLE, nodes, rels.filter((r) => r.id !== excludeId), source.id, target.id))
}

/**
 * Endrer type på en relasjon, og snur den hvis `reverse`. Blokkerer ugyldige valg.
 * Manuelle knekkpunkter beholdes (i motsatt rekkefølge ved snuing).
 */
export function changeRelation(editor, rel, relType, reverse = false) {
	const bindings = editor.getBindingsFromShape(rel, REL_BINDING)
	const start = bindings.find((b) => b.props.terminal === 'start')
	const end = bindings.find((b) => b.props.terminal === 'end')
	if (!start || !end) return false
	let source = editor.getShape(start.toId)
	let target = editor.getShape(end.toId)
	if (reverse) [source, target] = [target, source]
	if (!relationChoicesFor(editor, source, target, rel.id).some((c) => c.relType === relType)) {
		say(`Ugyldig: ${source.props.elementType} ${relType} ${target.props.elementType}`, 'error')
		return false
	}
	editor.markHistoryStoppingPoint('archimate-change-relation')
	editor.run(() => {
		const props = { relType }
		if (reverse) {
			props.waypoints = [...rel.props.waypoints].reverse()
			// Multiplicity hører til elementet i enden, så den følger med når relasjonen snus.
			props.sourceMult = rel.props.targetMult ?? ''
			props.targetMult = rel.props.sourceMult ?? ''
		}
		editor.updateShape({ id: rel.id, type: RELATION_SHAPE, props, meta: { ...rel.meta, relType } })
		if (reverse) {
			editor.updateBindings([
				{ ...start, props: { ...start.props, terminal: 'end' } },
				{ ...end, props: { ...end.props, terminal: 'start' } },
			])
		}
	})
	say(`${source.props.elementType} ${relType} ${target.props.elementType}`)
	return true
}

/** Gyldige relasjoner fra source til et nytt element av typen `type`. */
export function newTargetChoices(editor, source, type) {
	const notes = noteChoices(source.props.elementType, type)
	if (notes) return notes
	if (!isJunction(source.props.elementType) && !isJunction(type)) return relationChoices(source.props.elementType, type)
	const { nodes, rels } = pageGraph(editor)
	nodes.set('__new', type)
	return junctionChoices(TABLE, nodes, rels, source.id, '__new')
}

// --- Nesting ---------------------------------------------------------------

const isNestable = (s) => s?.type === ELEMENT_SHAPE && !isJunction(s.props.elementType) && !isNote(s.props.elementType)

/** Legger elementer inni `parent` og ber om valg av relasjon når dragningen er ferdig. */
export function nestInto(editor, parent, children) {
	const kids = children.filter((c) => isNestable(c) && c.parentId !== parent.id && !editor.hasAncestor(parent, c.id))
	if (!isNestable(parent) || !kids.length) return
	editor.reparentShapes(kids, parent.id)
	pendingNestAtom.set({ parentId: parent.id, childIds: kids.map((k) => k.id) })
}

/** Tar elementer ut av forelderen (til siden) og fjerner nesting-relasjonen. */
export function unnest(editor, childIds) {
	const kids = childIds.map((id) => editor.getShape(id)).filter(Boolean)
	editor.reparentShapes(kids.filter((k) => k.parentId !== editor.getCurrentPageId()), editor.getCurrentPageId())
	clearNesting(editor, kids.map((k) => k.id))
}

export function clearNesting(editor, childIds) {
	const updates = childIds
		.map((id) => editor.getShape(id))
		.filter((k) => k?.meta?.nesting)
		.map((k) => ({ id: k.id, type: k.type, meta: { ...k.meta, nesting: null } }))
	if (updates.length) editor.updateShapes(updates)
}

/** Gyldige nesting-relasjoner fra forelder til barna. */
export function nestingChoicesFor(editor, parentId, childIds) {
	const parent = editor.getShape(parentId)
	const kids = childIds.map((id) => editor.getShape(id)).filter(Boolean)
	if (!parent || !kids.length) return []
	return nestingChoices(TABLE, parent.props.elementType, kids.map((k) => k.props.elementType))
}

/** Lagrer nesting-relasjonen på barna. */
export function setNesting(editor, childIds, relType) {
	const updates = childIds
		.map((id) => editor.getShape(id))
		.filter(Boolean)
		.map((k) => ({
			id: k.id,
			type: k.type,
			meta: { ...k.meta, nesting: { relType, relationshipId: k.meta?.nesting?.relationshipId ?? `id-nest-${k.id.slice(6)}` } },
		}))
	editor.updateShapes(updates)
	const parent = editor.getShape(editor.getShape(childIds[0])?.parentId)
	say(`Nestet: ${parent?.props?.elementType ?? '?'} ${relType} ${updates.length === 1 ? editor.getShape(childIds[0]).props.elementType : `${updates.length} elementer`}`)
}
