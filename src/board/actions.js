// Handlinger som deles av palett, verktøy og koblingshåndtak.
import { createShapeId, createBindingId } from 'tldraw'
import { ELEMENT_SHAPE } from './shapes/elementShape.js'
import { RELATION_SHAPE, REL_BINDING } from './shapes/relationShape.js'
import { ELEMENT_TYPES, defaultLayer } from './model/elements.js'
import { checkRelation, allowedRelations } from './model/validate.js'
import TABLE from './model/relationships.js'
import { say } from './state.js'

export const ELEMENT_SIZE = { w: 160, h: 70 }

/** Oppretter et element sentrert på `center` (sidekoordinater). Returnerer id. */
const GROUPING_SIZE = { w: 320, h: 200 }

export function addElement(editor, elementType, center, layer = defaultLayer(elementType)) {
	const id = createShapeId()
	const size = elementType === 'Grouping' ? GROUPING_SIZE : ELEMENT_SIZE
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
	say(`${ELEMENT_TYPES[elementType]?.label ?? elementType} lagt til. Dobbeltklikk for å gi navn.`)
	return id
}

/** Oppretter relasjonen hvis den er gyldig etter B.5. Returnerer shape-id eller null. */
export function createRelation(editor, source, target, relType) {
	const s = source.props.elementType
	const t = target.props.elementType
	const { status } = checkRelation(TABLE, s, relType, t)
	if (status === 'invalid' || status === 'unknown') {
		const ok = allowedRelations(TABLE, s, t).map((r) => r.relType)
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

/** Gyldige relasjoner fra kilde til mål, direkte først. */
export function relationChoices(sourceType, targetType) {
	const order = { direct: 0, derived: 1 }
	return allowedRelations(TABLE, sourceType, targetType).sort((a, b) => order[a.status] - order[b.status])
}
