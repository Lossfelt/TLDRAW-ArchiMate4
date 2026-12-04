// Verktøy: trykk på kildeelement, slipp på målelement. Ugyldige relasjoner blokkeres.
import { StateNode, createShapeId, createBindingId } from 'tldraw'
import { ELEMENT_SHAPE } from '../shapes/elementShape.js'
import { RELATION_SHAPE, REL_BINDING } from '../shapes/relationShape.js'
import { checkRelation, allowedRelations } from '../model/validate.js'
import TABLE from '../model/relationships.js'
import { relTypeAtom, say } from '../state.js'

export const RELATION_TOOL = 'archimate-relation'

export class ArchimateRelationTool extends StateNode {
	static id = RELATION_TOOL

	onEnter() {
		this.source = null
		this.editor.setCursor({ type: 'cross', rotation: 0 })
		say(`${relTypeAtom.get()}: dra fra kilde til mål`)
	}

	onExit() {
		this.source = null
		this.editor.setCursor({ type: 'default', rotation: 0 })
	}

	hit() {
		return this.editor.getShapeAtPoint(this.editor.inputs.getCurrentPagePoint(), {
			hitInside: true,
			filter: (s) => s.type === ELEMENT_SHAPE,
		})
	}

	onPointerDown() {
		this.source = this.hit() ?? null
		if (!this.source) say('Start på et ArchiMate-element', 'warn')
	}

	onPointerUp() {
		const source = this.source
		this.source = null
		if (!source) return
		const target = this.hit()
		if (!target || target.id === source.id) return
		createRelation(this.editor, source, target, relTypeAtom.get())
	}

	onCancel() {
		this.editor.setCurrentTool('select')
	}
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
