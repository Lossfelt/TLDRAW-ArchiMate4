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
import { ELEMENT_TYPES, fillFor } from '../model/elements.js'
import { icon } from './icons.js'

export const ELEMENT_SHAPE = 'archimate-element'

// Nye props krever en ny versjon her, ellers blir eksisterende boards ugyldige.
const versions = createShapePropsMigrationIds(ELEMENT_SHAPE, { AddLayer: 1 })

const BOX = {
	border: '1px solid #000',
	boxSizing: 'border-box',
	display: 'flex',
	alignItems: 'center',
	justifyContent: 'center',
	fontFamily: 'Arial, sans-serif',
	fontSize: 13,
	textAlign: 'center',
	padding: '4px 26px 4px 6px',
	position: 'relative',
	overflow: 'hidden',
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

	getGeometry(shape) {
		return new Rectangle2d({ width: shape.props.w, height: shape.props.h, isFilled: true })
	}

	component(shape) {
		const { elementType, name, layer } = shape.props
		const def = ELEMENT_TYPES[elementType]
		const editing = this.editor.getEditingShapeId() === shape.id
		return h(
			HTMLContainer,
			{ style: { ...BOX, background: fillFor(elementType, layer) }, title: def?.label ?? elementType },
			editing ? this.nameEditor(shape) : name || def?.label || elementType,
			icon(def?.icon)
		)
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
			}, 30)
		}
		return h('textarea', {
			ref: focus,
			defaultValue: shape.props.name,
			onPointerDown: stopEventPropagation,
			onChange: (e) =>
				this.editor.updateShape({ id: shape.id, type: shape.type, props: { name: e.currentTarget.value } }),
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

	getIndicatorPath(shape) {
		const p = new Path2D()
		p.rect(0, 0, shape.props.w, shape.props.h)
		return p
	}

	onResize(shape, info) {
		return resizeBox(shape, info)
	}
}
