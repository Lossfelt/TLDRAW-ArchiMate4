// Verktøy: trykk på kildeelement, slipp på målelement. Ugyldige relasjoner blokkeres.
import { StateNode } from 'tldraw'
import { ELEMENT_SHAPE } from '../shapes/elementShape.js'
import { createRelation } from '../actions.js'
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
