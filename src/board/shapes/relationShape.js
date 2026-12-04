// ArchiMate-relasjon som egen shape, bundet til to elementer med 'archimate-rel'.
// Ruten lagres som punkter relativt til shapens x/y. Ortogonal som standard, med hopp.
import {
	ShapeUtil,
	BindingUtil,
	Polyline2d,
	SVGContainer,
	T,
	Vec,
	createShapePropsMigrationIds,
	createShapePropsMigrationSequence,
} from 'tldraw'
import { createElement as h } from 'react'
import { NOTATION } from '../model/notation.js'
import { checkRelation } from '../model/validate.js'
import { orthogonalRoute, straightRoute, findJumps, pathWithJumps, angle } from '../model/route.js'
import TABLE from '../model/relationships.js'
import { head } from './heads.js'

export const RELATION_SHAPE = 'archimate-relation'
export const REL_BINDING = 'archimate-rel'
const INVALID = '#d40000'
const JUMP_RADIUS = 5

const versions = createShapePropsMigrationIds(RELATION_SHAPE, { AddRoutePoints: 1 })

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

const toPage = (shape) => shape.props.points.map((p) => ({ x: p.x + shape.x, y: p.y + shape.y }))

export class ArchimateRelationUtil extends ShapeUtil {
	static type = RELATION_SHAPE
	static props = {
		relType: T.string,
		route: T.literalEnum('orthogonal', 'straight'),
		points: T.arrayOf(T.object({ x: T.number, y: T.number })),
	}
	static migrations = createShapePropsMigrationSequence({
		sequence: [
			{
				id: versions.AddRoutePoints,
				up(props) {
					props.route = 'orthogonal'
					props.points = [{ x: 0, y: 0 }, { x: props.endX ?? 100, y: props.endY ?? 0 }]
					delete props.endX
					delete props.endY
				},
				down(props) {
					const last = props.points.at(-1) ?? { x: 100, y: 0 }
					props.endX = last.x
					props.endY = last.y
					delete props.route
					delete props.points
				},
			},
		],
	})

	getDefaultProps() {
		return { relType: 'Serving', route: 'orthogonal', points: [{ x: 0, y: 0 }, { x: 100, y: 0 }] }
	}

	canResize() {
		return false
	}

	hideSelectionBoundsFg() {
		return true
	}

	getGeometry(shape) {
		return new Polyline2d({ points: shape.props.points.map((p) => new Vec(p.x, p.y)) })
	}

	jumps(shape) {
		const others = this.editor
			.getCurrentPageShapes()
			.filter((s) => s.type === RELATION_SHAPE && s.id !== shape.id)
			.map((s) => toPage(s).map((p) => ({ x: p.x - shape.x, y: p.y - shape.y })))
		return findJumps(shape.props.points, others, JUMP_RADIUS)
	}

	drawing(shape) {
		const { points, relType } = shape.props
		const n = NOTATION[relType] ?? NOTATION.Association
		const invalid = relationStatus(this.editor, shape) === 'invalid'
		const color = invalid ? INVALID : '#000'
		const first = angle(points[0], points[1])
		const last = angle(points.at(-2), points.at(-1))
		const end = points.at(-1)
		const mid = points[Math.floor((points.length - 1) / 2)]
		return h(
			'g',
			null,
			h('path', { d: pathWithJumps(points, this.jumps(shape), JUMP_RADIUS), fill: 'none', stroke: color, strokeWidth: invalid ? 2 : 1.2, strokeDasharray: n.dash ?? undefined }),
			n.start && h('g', { transform: `translate(${points[0].x} ${points[0].y}) rotate(${first + 180})` }, head(n.start, color)),
			n.end && h('g', { transform: `translate(${end.x} ${end.y}) rotate(${last})` }, head(n.end, color)),
			invalid && h('text', { x: mid.x + 6, y: mid.y - 6, fill: INVALID, fontSize: 12, fontFamily: 'Arial' }, `Ugyldig ${relType}`)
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
		shape.props.points.forEach((pt, i) => (i ? p.lineTo(pt.x, pt.y) : p.moveTo(pt.x, pt.y)))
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
		const page = rel.props.route === 'straight' ? straightRoute(a, b) : orthogonalRoute(a, b)
		const o = page[0]
		const points = page.map((p) => ({ x: p.x - o.x, y: p.y - o.y }))
		// Vakt mot løkke: onAfterChangeFromShape fyrer også på denne oppdateringen.
		const same = (u, v) => Math.abs(u - v) < 0.01
		const unchanged =
			same(rel.x, o.x) && same(rel.y, o.y) && points.length === rel.props.points.length &&
			points.every((p, i) => same(p.x, rel.props.points[i].x) && same(p.y, rel.props.points[i].y))
		if (unchanged) return
		this.editor.updateShape({ id: rel.id, type: rel.type, x: o.x, y: o.y, props: { points } })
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
