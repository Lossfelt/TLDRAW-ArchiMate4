// Spike 01: ArchiMate relationship as a custom shape bound to two elements.
import { ShapeUtil, BindingUtil, Edge2d, SVGContainer, T, Vec } from 'tldraw'
import { createElement as h } from 'react'

// Notasjon: linjestil, hode ved kilde, hode ved mål.
const NOTATION = {
	Composition: { dash: null, start: 'diamondFilled', end: null },
	Aggregation: { dash: null, start: 'diamondHollow', end: null },
	Assignment: { dash: null, start: 'dot', end: 'arrowFilled' },
	Realization: { dash: '6 4', start: null, end: 'triangleHollow' },
	Serving: { dash: null, start: null, end: 'arrowOpen' },
	Access: { dash: '2 3', start: null, end: 'arrowOpenSmall' },
	Influence: { dash: '6 4', start: null, end: 'arrowOpen' },
	Triggering: { dash: null, start: null, end: 'triangleFilled' },
	Flow: { dash: '6 4', start: null, end: 'triangleFilled' },
	Specialization: { dash: null, start: null, end: 'triangleHollow' },
	Association: { dash: null, start: null, end: null },
}

// Tegner et hode med spissen i (0,0), pekende i +x, rotert etterpå.
function head(kind) {
	const k = { stroke: '#000', strokeWidth: 1.2 }
	switch (kind) {
		case 'arrowOpen':
			return h('path', { d: 'M-10 -5L0 0L-10 5', fill: 'none', ...k })
		case 'arrowOpenSmall':
			return h('path', { d: 'M-7 -4L0 0L-7 4', fill: 'none', ...k })
		case 'arrowFilled':
			return h('path', { d: 'M-10 -5L0 0L-10 5z', fill: '#000', ...k })
		case 'triangleFilled':
			return h('path', { d: 'M-12 -6L0 0L-12 6z', fill: '#000', ...k })
		case 'triangleHollow':
			return h('path', { d: 'M-14 -7L0 0L-14 7z', fill: '#fff', ...k })
		case 'diamondFilled':
			return h('path', { d: 'M0 0L-8 -5L-16 0L-8 5z', fill: '#000', ...k })
		case 'diamondHollow':
			return h('path', { d: 'M0 0L-8 -5L-16 0L-8 5z', fill: '#fff', ...k })
		case 'dot':
			return h('circle', { cx: -3, cy: 0, r: 3, fill: '#000', ...k })
		default:
			return null
	}
}

export class ArchimateRelationUtil extends ShapeUtil {
	static type = 'archimate-relation'
	static props = { endX: T.number, endY: T.number, relType: T.string }

	getDefaultProps() {
		return { endX: 100, endY: 0, relType: 'Serving' }
	}

	canResize() {
		return false
	}

	getGeometry(shape) {
		return new Edge2d({ start: new Vec(0, 0), end: new Vec(shape.props.endX, shape.props.endY) })
	}

	drawing(shape) {
		const { endX, endY, relType } = shape.props
		const n = NOTATION[relType] ?? NOTATION.Association
		const deg = (Math.atan2(endY, endX) * 180) / Math.PI
		return h(
			'g',
			null,
			h('line', { x1: 0, y1: 0, x2: endX, y2: endY, stroke: '#000', strokeWidth: 1.2, strokeDasharray: n.dash ?? undefined }),
			n.start && h('g', { transform: `rotate(${deg + 180})` }, head(n.start)),
			n.end && h('g', { transform: `translate(${endX} ${endY}) rotate(${deg})` }, head(n.end))
		)
	}

	component(shape) {
		return h(SVGContainer, null, this.drawing(shape))
	}

	// Brukes ved eksport og skjermbilder; uten denne klippes linjer og hoder.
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

// Skjæringspunkt mellom linjen sentrum->mot og rektangelets kant.
function clipToBox(box, toward) {
	const c = new Vec(box.x + box.w / 2, box.y + box.h / 2)
	const d = Vec.Sub(toward, c)
	if (d.x === 0 && d.y === 0) return c
	const sx = d.x === 0 ? Infinity : box.w / 2 / Math.abs(d.x)
	const sy = d.y === 0 ? Infinity : box.h / 2 / Math.abs(d.y)
	return Vec.Add(c, Vec.Mul(d, Math.min(sx, sy)))
}

export class ArchimateRelBindingUtil extends BindingUtil {
	static type = 'archimate-rel'
	static props = { terminal: T.string }

	getDefaultProps() {
		return { terminal: 'start' }
	}

	update(relId) {
		const rel = this.editor.getShape(relId)
		if (!rel) return
		const bs = this.editor.getBindingsFromShape(rel, 'archimate-rel')
		const src = bs.find((b) => b.props.terminal === 'start')
		const tgt = bs.find((b) => b.props.terminal === 'end')
		if (!src || !tgt) return
		const a = this.editor.getShapePageBounds(src.toId)
		const b = this.editor.getShapePageBounds(tgt.toId)
		if (!a || !b) return
		const p1 = clipToBox(a, b.center)
		const p2 = clipToBox(b, a.center)
		this.editor.updateShape({ id: rel.id, type: rel.type, x: p1.x, y: p1.y, props: { endX: p2.x - p1.x, endY: p2.y - p1.y } })
	}

	onAfterCreate({ binding }) {
		this.update(binding.fromId)
	}

	onAfterChangeToShape({ binding }) {
		this.update(binding.fromId)
	}

	onBeforeDeleteToShape({ binding }) {
		this.editor.deleteShape(binding.fromId)
	}
}
