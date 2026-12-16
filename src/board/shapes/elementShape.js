// ArchiMate-element som egen tldraw-shape.
import {
	ShapeUtil,
	Rectangle2d,
	HTMLContainer,
	T,
	resizeBox,
	stopEventPropagation,
	createShapePropsMigrationIds,
	createShapePropsMigrationSequence,
} from 'tldraw'
import { createElement as h } from 'react'
import { typeDef } from '../model/elements.js'
import { outlinePath, labelBox } from '../model/outlines.js'
import { ElementSvg, elementParts } from './elementSvg.js'
import { nestingStatus, fitAroundChildren } from '../model/nesting.js'
import TABLE from '../model/relationships.js'
import { nestInto, clearNesting } from '../actions.js'
import { pendingNestAtom } from '../state.js'

export const ELEMENT_SHAPE = 'archimate-element'

// Nye props krever en ny versjon her, ellers blir eksisterende boards ugyldige.
const versions = createShapePropsMigrationIds(ELEMENT_SHAPE, { AddLayer: 1 })

const FONT = { family: 'Arial, sans-serif', size: 13 }

function labelStyle(kind, w, h, hasIcon, container, label) {
	const b = labelBox(kind, w, h, hasIcon, container, label)
	const topLeft = b.align === 'top-left'
	return {
		position: 'absolute', left: b.left, top: b.top, right: b.right, bottom: b.bottom,
		display: 'flex', alignItems: b.align === 'below' || b.align === 'top' ? 'flex-start' : 'center', justifyContent: topLeft ? 'flex-start' : 'center',
		textAlign: topLeft ? 'left' : 'center', fontFamily: FONT.family, fontSize: b.align === 'below' ? 11 : FONT.size,
		fontWeight: topLeft ? 'bold' : 'normal', overflow: 'hidden', lineHeight: 1.2, overflowWrap: 'anywhere', whiteSpace: 'pre-wrap',
	}
}

// Junctions viser bare navnet når de har et; elementer viser typen som standard.
function labelText({ elementType, name }) {
	const def = typeDef(elementType)
	return name || (def?.outline === 'junction' || def?.outline === 'note' ? '' : def?.label || elementType)
}

// Tekstbryting for eksport: SVG har ingen automatisk linjebryting. Bredden måles med
// samme font som på lerretet, så eksporten bryter likt med visningen (pre-wrap og
// overflow-wrap: anywhere). Linjeskift i navnet (Shift+Enter) beholdes.
let measureCtx
function measurer(font) {
	measureCtx ??= globalThis.OffscreenCanvas
		? new OffscreenCanvas(1, 1).getContext('2d')
		: globalThis.document?.createElement('canvas').getContext('2d') ?? null
	if (!measureCtx) return (t) => t.length * parseFloat(font.match(/(\d+)px/)[1]) * 0.55
	return (t) => {
		measureCtx.font = font
		return measureCtx.measureText(t).width
	}
}

export function wrap(text, width, font = `${FONT.size}px ${FONT.family}`) {
	const measure = measurer(font)
	const fits = (t) => measure(t) <= width
	const lines = []
	for (const para of text.split('\n')) {
		let line = ''
		for (const word of para.split(/\s+/).filter(Boolean)) {
			const next = line ? line + ' ' + word : word
			if (fits(next)) {
				line = next
				continue
			}
			if (line) lines.push(line)
			line = word
			// Ord som er bredere enn boksen brytes midt i, som overflow-wrap: anywhere.
			while (!fits(line) && line.length > 1) {
				let n = line.length - 1
				while (n > 1 && !fits(line.slice(0, n))) n--
				lines.push(line.slice(0, n))
				line = line.slice(n)
			}
		}
		lines.push(line)
	}
	return lines
}

export class ArchimateElementUtil extends ShapeUtil {
	static type = ELEMENT_SHAPE
	static props = { w: T.number, h: T.number, elementType: T.string, name: T.string, layer: T.string }
	static migrations = createShapePropsMigrationSequence({
		sequence: [
			{
				id: versions.AddLayer,
				up(props) {
					props.layer ??= ''
				},
				down(props) {
					delete props.layer
				},
			},
		],
	})

	getDefaultProps() {
		return { w: 160, h: 70, elementType: 'BusinessActor', name: '', layer: '' }
	}

	canEdit() {
		return true
	}

	// Nesting: elementer kan legges inni andre elementer (ikke i junctions).
	canReceiveNewChildrenOfType(shape, type) {
		const outline = typeDef(shape.props.elementType)?.outline
		return type === ELEMENT_SHAPE && outline !== 'junction' && outline !== 'note'
	}

	// Barna beholder størrelsen når forelderen endres.
	canResizeChildren() {
		return false
	}

	onDragShapesIn(shape, shapes) {
		nestInto(this.editor, shape, shapes)
	}

	onDragShapesOut(shape, shapes, info) {
		const kids = shapes.filter((s) => s.parentId === shape.id)
		if (!kids.length) return
		// Dras de rett inn i et annet element, tar det elementets onDragShapesIn over.
		if (!info.nextDraggingOverShapeId) this.editor.reparentShapes(kids, this.editor.getCurrentPageId())
		clearNesting(this.editor, kids.map((k) => k.id))
		const pending = pendingNestAtom.get()
		if (pending?.parentId === shape.id) pendingNestAtom.set(null)
	}

	hasChildren(shape) {
		return this.editor.getSortedChildIdsForParent(shape.id).length > 0
	}

	/** Status for nestingen til dette elementet, se model/nesting.js. */
	nesting(shape) {
		const parent = this.editor.getShape(shape.parentId)
		const parentType = parent?.type === ELEMENT_SHAPE ? parent.props.elementType : null
		return { parent, status: nestingStatus(TABLE, parentType, shape.props.elementType, shape.meta?.nesting) }
	}

	isAspectRatioLocked(shape) {
		return typeDef(shape.props.elementType)?.outline === 'junction'
	}

	getGeometry(shape) {
		// Grouping er hul, så elementer inni kan velges og flyttes.
		const isFilled = shape.props.elementType !== 'Grouping'
		return new Rectangle2d({ width: shape.props.w, height: shape.props.h, isFilled })
	}

	component(shape) {
		const { elementType, layer, w, h: height } = shape.props
		const def = typeDef(elementType)
		const editing = this.editor.getEditingShapeId() === shape.id
		const kind = def?.outline ?? 'rect'
		return h(
			HTMLContainer,
			{ style: { position: 'relative', width: w, height, overflow: 'visible' }, title: def?.label ?? elementType },
			h(ElementSvg, { elementType, layer, w, h: height, label: labelText(shape.props) }),
			h('div', { style: labelStyle(kind, w, height, !!def?.icon, this.hasChildren(shape), labelText(shape.props)) }, editing ? this.nameEditor(shape) : labelText(shape.props)),
			this.nestingMarker(shape)
		)
	}

	// Rød markør når nestingen mangler relasjon eller er ugyldig (ikke mens menyen venter).
	nestingMarker(shape) {
		const { status } = this.nesting(shape)
		if (status !== 'missing' && status !== 'invalid') return null
		if (pendingNestAtom.get()?.childIds?.includes(shape.id)) return null
		const text = status === 'missing' ? 'Nestet uten relasjon' : `Ugyldig nesting: ${shape.meta.nesting.relType}`
		return h('div', {
			title: `${text}. Marker elementet for å velge relasjon.`,
			style: {
				position: 'absolute', left: -7, top: -7, width: 14, height: 14, borderRadius: 7, background: '#d40000',
				color: '#fff', fontSize: 11, fontWeight: 'bold', lineHeight: '14px', textAlign: 'center', fontFamily: 'Arial',
			},
		}, '!')
	}

	toSvg(shape) {
		const { elementType, layer, w, h: height } = shape.props
		const def = typeDef(elementType)
		const kind = def?.outline ?? 'rect'
		const label = labelText(shape.props)
		const b = labelBox(kind, w, height, !!def?.icon, this.hasChildren(shape), label)
		const topLeft = b.align === 'top-left'

		const size = b.align === 'below' ? 11 : FONT.size
		const lines = label ? wrap(label, w - b.left - b.right, `${topLeft ? 'bold ' : ''}${size}px ${FONT.family}`) : []
		const lh = size * 1.2
		const cx = topLeft ? b.left : b.left + (w - b.left - b.right) / 2
		const cy = b.align === 'below' || b.align === 'top' ? b.top + lh / 2 : b.top + (height - b.top - b.bottom) / 2 - ((lines.length - 1) * lh) / 2
		const text = h(
			'text',
			{ fontFamily: FONT.family, fontSize: size, fontWeight: topLeft ? 'bold' : 'normal', textAnchor: topLeft ? 'start' : 'middle', dominantBaseline: 'central' },
			...lines.map((l, i) => h('tspan', { key: i, x: cx, y: cy + i * lh }, l))
		)
		return h('g', null, ...elementParts(elementType, layer, w, height, label), text)
	}

	// Ingen onBlur: et ekte dobbeltklikk flytter fokus til canvas etter at feltet er
	// åpnet, og ville lukket det med en gang. tldraw avslutter redigering ved klikk utenfor.
	nameEditor(shape) {
		const done = () => {
			this.editor.setEditingShape(null)
			this.editor.setCurrentTool('select.idle')
		}
		const focus = (el) => {
			if (!el || el.dataset.focused) return
			el.dataset.focused = '1'
			setTimeout(() => {
				el.focus()
				el.select()
				this.growToFit(shape.id, el)
			}, 30)
		}
		return h('textarea', {
			ref: focus,
			defaultValue: shape.props.name,
			onPointerDown: stopEventPropagation,
			onChange: (e) => {
				this.editor.updateShape({ id: shape.id, type: shape.type, props: { name: e.currentTarget.value } })
				this.growToFit(shape.id, e.currentTarget)
			},
			onKeyDown: (e) => {
				if (e.key === 'Escape' || (e.key === 'Enter' && !e.shiftKey)) {
					e.preventDefault()
					done()
				}
			},
			style: {
				width: '100%',
				height: '100%',
				resize: 'none',
				border: 'none',
				background: 'transparent',
				font: 'inherit',
				textAlign: 'center',
				pointerEvents: 'all',
				outline: 'none',
			},
		})
	}

	// Elementet vokser nedover når teksten ikke får plass mens den skrives. Det krymper
	// aldri av seg selv, så brukeren kan justere størrelsen etterpå.
	growToFit(id, el) {
		const shape = this.editor.getShape(id)
		const outline = typeDef(shape?.props.elementType)?.outline
		if (!shape || outline === 'junction' || outline === 'grouping') return
		const extra = el.scrollHeight - el.clientHeight
		if (extra > 1) this.editor.updateShape({ id, type: shape.type, props: { h: Math.ceil(shape.props.h + extra) } })
	}

	getIndicatorPath(shape) {
		const kind = typeDef(shape.props.elementType)?.outline ?? 'rect'
		return new Path2D(outlinePath(kind, shape.props.w, shape.props.h, labelText(shape.props)))
	}

	// Nestede barn skal ligge i ro på siden mens forelderen endrer størrelse. Barnas
	// x/y er relative til forelderens hjørne, så de må kompenseres når hjørnet flytter seg.
	// Forelderen kan heller ikke bli mindre enn barna (med luft og plass til navnet).
	onResizeStart(shape) {
		this.resizeKids().set(shape.id, this.captureKids(shape))
	}

	onResizeEnd(shape) {
		this.resizeKids().delete(shape.id)
	}

	onResize(shape, info) {
		const next = resizeBox(shape, info)
		const cache = this.resizeKids()
		if (!cache.has(shape.id)) cache.set(shape.id, this.captureKids(shape))
		const kids = cache.get(shape.id)
		if (!kids.length) return next
		const fit = fitAroundChildren({ x: next.x, y: next.y, w: next.props.w, h: next.props.h }, kids)
		this.editor.updateShapes(kids.map((k) => ({ id: k.id, type: k.type, x: k.x - fit.x, y: k.y - fit.y })))
		return { ...next, x: fit.x, y: fit.y, props: { ...next.props, w: fit.w, h: fit.h } }
	}

	resizeKids() {
		this._resizeKids ??= new Map()
		return this._resizeKids
	}

	/** Barnas posisjon og størrelse i forelderens foreldrerom, slik onResize regner. */
	captureKids(shape) {
		return this.editor
			.getSortedChildIdsForParent(shape.id)
			.map((id) => this.editor.getShape(id))
			.filter(Boolean)
			.map((k) => {
				const b = this.editor.getShapePageBounds(k)
				const p = this.editor.getPointInParentSpace(shape, { x: b.x, y: b.y })
				return { id: k.id, type: k.type, x: p.x, y: p.y, w: b.w, h: b.h }
			})
	}
}
