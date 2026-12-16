// ArchiMate-relasjon som egen shape, bundet til to elementer med 'archimate-rel'.
// Ruten lagres som punkter relativt til shapens x/y. Ortogonal som standard, med hopp.
import {
	ShapeUtil,
	BindingUtil,
	Polyline2d,
	Rectangle2d,
	Group2d,
	SVGContainer,
	T,
	Vec,
	createShapePropsMigrationIds,
	createShapePropsMigrationSequence,
} from 'tldraw'
import { createElement as h, Fragment } from 'react'
import { notationFor } from '../model/notation.js'
import { checkRelation } from '../model/validate.js'
import { isJunction, junctionStatus } from '../model/junction.js'
import { isNote, NOTE_RELATION } from '../model/note.js'
import { findJumps, pathWithJumps, angle } from '../model/route.js'
import { nameBox, nameLabel, nameEditor } from './relationName.js'
import TABLE from '../model/relationships.js'
import { head } from './heads.js'

export const RELATION_SHAPE = 'archimate-relation'
export const REL_BINDING = 'archimate-rel'
const INVALID = '#d40000'
const JUMP_RADIUS = 5

const versions = createShapePropsMigrationIds(RELATION_SHAPE, { AddRoutePoints: 1, AddWaypoints: 2, AddVariants: 3, AddName: 4, AddNameOffset: 5, AddMultiplicity: 6 })
const POINT = T.object({ x: T.number, y: T.number })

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

/** Alle relasjoner på siden som graf, til junction-sjekken. */
export function pageGraph(editor) {
	const nodes = new Map()
	const rels = []
	for (const s of editor.getCurrentPageShapes()) {
		if (s.type !== RELATION_SHAPE) {
			if (s.props?.elementType) nodes.set(s.id, s.props.elementType)
			continue
		}
		const ends = endpoints(editor, s)
		const toNote = ends && (isNote(ends.source.props.elementType) || isNote(ends.target.props.elementType))
		if (ends && !toNote) rels.push({ id: s.id, source: ends.source.id, target: ends.target.id, relType: s.props.relType })
	}
	return { nodes, rels }
}

/** {status, reason} for relasjonen, også når den går via en junction. */
export function relationCheck(editor, rel) {
	const ends = endpoints(editor, rel)
	if (!ends) return { status: 'unknown', reason: '' }
	const s = ends.source.props.elementType
	const t = ends.target.props.elementType
	if (isNote(s) || isNote(t)) {
		return rel.props.relType === NOTE_RELATION ? { status: 'direct', reason: '' } : { status: 'invalid', reason: `Notater kobles med ${NOTE_RELATION}` }
	}
	if (isJunction(s) || isJunction(t)) {
		const { nodes, rels } = pageGraph(editor)
		return junctionStatus(TABLE, nodes, rels).get(rel.id) ?? { status: 'unknown', reason: '' }
	}
	const { status } = checkRelation(TABLE, s, rel.props.relType, t)
	return { status, reason: status === 'invalid' ? `Ugyldig ${rel.props.relType}` : '' }
}

export function relationStatus(editor, rel) {
	return relationCheck(editor, rel).status
}

export const toPage = (shape) => shape.props.points.map((p) => ({ x: p.x + shape.x, y: p.y + shape.y }))

// Etikett (influence-styrke) ved pilspissen: litt inn på siste segment, over eller til høyre for linjen.
const LABEL_BACK = 22
const LABEL_SIDE = 7
function labelNearEnd(points) {
	const q = points.at(-1)
	const p = points.at(-2)
	const len = Math.hypot(q.x - p.x, q.y - p.y) || 1
	const back = Math.min(LABEL_BACK, len / 2)
	const x = q.x - ((q.x - p.x) / len) * back
	const y = q.y - ((q.y - p.y) / len) * back
	const horizontal = Math.abs(q.y - p.y) < Math.abs(q.x - p.x)
	return horizontal
		? { x, y: y - LABEL_SIDE, textAnchor: 'middle' }
		: { x: x + LABEL_SIDE, y, textAnchor: 'start', dominantBaseline: 'central' }
}

// Multiplicity ved en ende: like ved endepunktet, under linjen (vannrett) eller til
// venstre (loddrett), så den ikke kolliderer med influence-styrken på motsatt side.
const MULT_GAP = 6
function multNearEnd(points, atStart) {
	const q = atStart ? points[0] : points.at(-1)
	const p = atStart ? points[1] : points.at(-2)
	const horizontal = Math.abs(q.y - p.y) < Math.abs(q.x - p.x)
	if (horizontal) {
		const inward = p.x > q.x ? 1 : -1
		return { x: q.x + inward * MULT_GAP, y: q.y + 13, textAnchor: inward > 0 ? 'start' : 'end' }
	}
	const inward = p.y > q.y ? 1 : -1
	return { x: q.x - MULT_GAP, y: q.y + inward * 14, textAnchor: 'end', dominantBaseline: 'central' }
}

function multLabels(shape, color) {
	const { points, sourceMult, targetMult } = shape.props
	const text = (value, atStart) =>
		value && h('text', { key: atStart ? 's' : 't', ...multNearEnd(points, atStart), fill: color, fontSize: 11, fontFamily: 'Arial' }, value)
	return [text(sourceMult, true), text(targetMult, false)]
}

export class ArchimateRelationUtil extends ShapeUtil {
	static type = RELATION_SHAPE
	static props = {
		relType: T.string,
		route: T.literalEnum('orthogonal', 'straight'),
		points: T.arrayOf(POINT),
		// Manuelle knekkpunkter i sidekoordinater. Tom liste = automatisk ruting.
		waypoints: T.arrayOf(POINT),
		// Varianter, se model/notation.js.
		accessType: T.literalEnum('write', 'read', 'readwrite', 'access'),
		strength: T.string,
		directed: T.boolean,
		name: T.string,
		// Flytting av navnet, relativt til midten av lengste segment.
		nameOffset: POINT,
		// Multiplicity i hver ende, se model/multiplicity.js. Tom streng = ingen.
		sourceMult: T.string,
		targetMult: T.string,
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
			{
				id: versions.AddWaypoints,
				up(props) {
					props.waypoints = []
				},
				down(props) {
					delete props.waypoints
				},
			},
			{
				id: versions.AddVariants,
				up(props) {
					props.accessType = 'write'
					props.strength = ''
					props.directed = false
				},
				down(props) {
					delete props.accessType
					delete props.strength
					delete props.directed
				},
			},
			{
				id: versions.AddName,
				up(props) {
					props.name = ''
				},
				down(props) {
					delete props.name
				},
			},
			{
				id: versions.AddNameOffset,
				up(props) {
					props.nameOffset = { x: 0, y: 0 }
				},
				down(props) {
					delete props.nameOffset
				},
			},
			{
				id: versions.AddMultiplicity,
				up(props) {
					props.sourceMult = ''
					props.targetMult = ''
				},
				down(props) {
					delete props.sourceMult
					delete props.targetMult
				},
			},
		],
	})

	getDefaultProps() {
		return {
			relType: 'Serving', route: 'orthogonal', points: [{ x: 0, y: 0 }, { x: 100, y: 0 }], waypoints: [],
			accessType: 'write', strength: '', directed: false, name: '', nameOffset: { x: 0, y: 0 }, sourceMult: '', targetMult: '',
		}
	}

	// Dobbeltklikk gir navn til relasjonen.
	canEdit() {
		return true
	}

	canResize() {
		return false
	}

	hideSelectionBoundsFg() {
		return true
	}

	hideRotateHandle() {
		return true
	}

	hideResizeHandles() {
		return true
	}

	// Relasjonen følger elementene; flytting gjøres med segmenthåndtakene.
	onTranslate(initial) {
		return { id: initial.id, type: initial.type, x: initial.x, y: initial.y }
	}

	getGeometry(shape) {
		const line = new Polyline2d({ points: shape.props.points.map((p) => new Vec(p.x, p.y)) })
		if (!shape.props.name) return line
		const b = nameBox(shape)
		return new Group2d({ children: [line, new Rectangle2d({ x: b.x, y: b.y, width: b.w, height: b.h, isFilled: true, isLabel: true })] })
	}

	jumps(shape) {
		const others = this.editor
			.getCurrentPageShapes()
			.filter((s) => s.type === RELATION_SHAPE && s.id !== shape.id)
			.map((s) => toPage(s).map((p) => ({ x: p.x - shape.x, y: p.y - shape.y })))
		return findJumps(shape.props.points, others, JUMP_RADIUS)
	}

	drawing(shape, editing = false) {
		const { points } = shape.props
		const n = notationFor(shape.props.relType, shape.props)
		const check = relationCheck(this.editor, shape)
		const invalid = check.status === 'invalid'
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
			n.label && h('text', { ...labelNearEnd(points), fill: color, fontSize: 13, fontWeight: 'bold', fontFamily: 'Arial' }, n.label),
			invalid && (!check.lead || check.lead === shape.id) && h('text', { x: mid.x + 6, y: mid.y - 6, fill: INVALID, fontSize: 12, fontFamily: 'Arial' }, check.reason),
			shape.props.name && !editing && nameLabel(shape, color),
			...multLabels(shape, color)
		)
	}

	component(shape) {
		const editing = this.editor.getEditingShapeId() === shape.id
		return h(Fragment, null, h(SVGContainer, null, this.drawing(shape, editing)), editing && nameEditor(this.editor, shape))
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

// Rutingen gjøres samlet i main.js (model/layout.js), ikke her.
export class ArchimateRelBindingUtil extends BindingUtil {
	static type = REL_BINDING
	static props = { terminal: T.literalEnum('start', 'end') }

	getDefaultProps() {
		return { terminal: 'start' }
	}

	onBeforeDeleteToShape({ binding }) {
		this.editor.deleteShape(binding.fromId)
	}
}
