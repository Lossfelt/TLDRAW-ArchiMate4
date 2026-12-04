// ArchiMate-relasjon som egen shape, bundet til to elementer med 'archimate-rel'.
import {
	ShapeUtil,
	BindingUtil,
	Edge2d,
	SVGContainer,
	T,
	Vec,
	createShapePropsMigrationSequence,
} from 'tldraw'
import { createElement as h } from 'react'
import { NOTATION } from '../model/notation.js'
import { checkRelation } from '../model/validate.js'
import { clipToBox, center } from '../model/geometry.js'
import TABLE from '../model/relationships.js'
import { head } from './heads.js'

export const RELATION_SHAPE = 'archimate-relation'
export const REL_BINDING = 'archimate-rel'
const INVALID = '#d40000'

/** Kilde- og mål-shape for en relasjon, eller null. */
export function endpoints(editor, rel) {
	const bs = editor.getBindingsFromShape(rel, REL_BINDING)
	const s = bs.find((b) => b.props.terminal === 'start')
	const t = bs.find((b) => b.props.terminal === 'end')
	if (!s || !t) return null
	const source = editor.getShape(s.toId)
	const target = editor.getShape(t.toId)
	return source && target ? { source, target } : null
}

export function relationStatus(editor, rel) {
	const ends = endpoints(editor, rel)
	if (!ends) return 'unknown'
	return checkRelation(TABLE, ends.source.props.elementType, rel.props.relType, ends.target.props.elementType).status
}

export class ArchimateRelationUtil extends ShapeUtil {
	static type = RELATION_SHAPE
	static props = { endX: T.number, endY: T.number, relType: T.string }
	static migrations = createShapePropsMigrationSequence({ sequence: [] })

	getDefaultProps() {
		return { endX: 100, endY: 0, relType: 'Serving' }
	}

	canResize() {
		return false
	}

	hideSelectionBoundsFg() {
		return true
	}

	getGeometry(shape) {
		return new Edge2d({ start: new Vec(0, 0), end: new Vec(shape.props.endX, shape.props.endY) })
	}

	drawing(shape) {
		const { endX, endY, relType } = shape.props
		const n = NOTATION[relType] ?? NOTATION.Association
		const invalid = relationStatus(this.editor, shape) === 'invalid'
		const color = invalid ? INVALID : '#000'
		const deg = (Math.atan2(endY, endX) * 180) / Math.PI
		return h(
			'g',
			null,
			h('line', { x1: 0, y1: 0, x2: endX, y2: endY, stroke: color, strokeWidth: invalid ? 2 : 1.2, strokeDasharray: n.dash ?? undefined }),
			n.start && h('g', { transform: `rotate(${deg + 180})` }, head(n.start, color)),
			n.end && h('g', { transform: `translate(${endX} ${endY}) rotate(${deg})` }, head(n.end, color)),
			invalid && h('text', { x: endX / 2 + 6, y: endY / 2 - 6, fill: INVALID, fontSize: 12, fontFamily: 'Arial' }, `Ugyldig ${relType}`)
		)
	}

	component(shape) {
		return h(SVGContainer, null, this.drawing(shape))
	}

	// Brukes ved eksport; uten denne klippes linjer og hoder.
	toSvg(shape) {
		return this.drawing(shape)
	}

	getIndicatorPath(shape) {
		const p = new Path2D()
		p.moveTo(0, 0)
		p.lineTo(shape.props.endX, shape.props.endY)
		return p
	}
}

export class ArchimateRelBindingUtil extends BindingUtil {
	static type = REL_BINDING
	static props = { terminal: T.literalEnum('start', 'end') }

	getDefaultProps() {
		return { terminal: 'start' }
	}

	update(relId) {
		const rel = this.editor.getShape(relId)
		if (!rel) return
		const ends = endpoints(this.editor, rel)
		if (!ends) return
		const a = this.editor.getShapePageBounds(ends.source)
		const b = this.editor.getShapePageBounds(ends.target)
		if (!a || !b) return
		const p1 = clipToBox(a, center(b))
		const p2 = clipToBox(b, center(a))
		const next = { x: p1.x, y: p1.y, endX: p2.x - p1.x, endY: p2.y - p1.y }
		// Vakt mot løkke: onAfterChangeFromShape fyrer også på denne oppdateringen.
		const same = (u, v) => Math.abs(u - v) < 0.01
		if (same(rel.x, next.x) && same(rel.y, next.y) && same(rel.props.endX, next.endX) && same(rel.props.endY, next.endY)) return
		this.editor.updateShape({ id: rel.id, type: rel.type, x: next.x, y: next.y, props: { endX: next.endX, endY: next.endY } })
	}

	onAfterCreate({ binding }) {
		this.update(binding.fromId)
	}

	onAfterChangeToShape({ binding }) {
		this.update(binding.fromId)
	}

	// Relasjonen flyttet seg selv (f.eks. dratt): legg den tilbake mellom elementene.
	onAfterChangeFromShape({ binding }) {
		this.update(binding.fromId)
	}

	onBeforeDeleteToShape({ binding }) {
		this.editor.deleteShape(binding.fromId)
	}
}
