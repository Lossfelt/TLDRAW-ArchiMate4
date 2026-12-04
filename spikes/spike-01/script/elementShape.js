// Spike 01: minimal ArchiMate element shape (tldraw Desktop board script).
import { ShapeUtil, Rectangle2d, HTMLContainer, T, resizeBox } from 'tldraw'
import { createElement as h } from 'react'

// Lagfarger: ArchiMate-konvensjon, ikke normativt i spesifikasjonen.
const LAYER_FILL = {
	business: '#ffffb5',
	application: '#b5ffff',
	technology: '#c9e7b7',
}

// ArchiMate 4-typer. Common-elementer (Role, Process, Service, ...) har ingen fast
// lagfarge; fargen styres av props.layer (konvensjon, ikke semantikk).
LAYER_FILL.common = '#e0dcd5'
const ELEMENTS = {
	BusinessActor: { layer: 'business', icon: 'actor' },
	Role: { layer: 'common', icon: 'role' },
	Process: { layer: 'common', icon: 'process' },
	ApplicationComponent: { layer: 'application', icon: 'component' },
	Service: { layer: 'common', icon: 'service' },
	Node: { layer: 'technology', icon: 'node' },
}

function icon(kind) {
	const s = { stroke: '#000', fill: 'none', strokeWidth: 1.2 }
	const svg = (children) =>
		h('svg', { width: 22, height: 16, viewBox: '0 0 22 16', style: { position: 'absolute', top: 4, right: 4 } }, ...children)
	switch (kind) {
		case 'actor':
			return svg([
				h('circle', { key: 1, cx: 11, cy: 3, r: 2.5, ...s }),
				h('path', { key: 2, d: 'M11 5.5v5 M7 7.5h8 M11 10.5l-3 5 M11 10.5l3 5', ...s }),
			])
		case 'role':
			return svg([h('path', { key: 1, d: 'M6 3h10 M6 13h10 M6 3a2 5 0 0 0 0 10', ...s }), h('ellipse', { key: 2, cx: 16, cy: 8, rx: 2, ry: 5, ...s })])
		case 'process':
			return svg([h('path', { key: 1, d: 'M2 6h12v-3l6 5-6 5v-3h-12z', ...s })])
		case 'component':
			return svg([
				h('rect', { key: 1, x: 6, y: 1, width: 14, height: 14, ...s }),
				h('rect', { key: 2, x: 3, y: 3.5, width: 6, height: 3, ...s, fill: 'inherit' }),
				h('rect', { key: 3, x: 3, y: 9.5, width: 6, height: 3, ...s, fill: 'inherit' }),
			])
		case 'service':
			return svg([h('rect', { key: 1, x: 2, y: 3, width: 18, height: 10, rx: 5, ...s })])
		case 'node':
			return svg([h('path', { key: 1, d: 'M2 5h14v10h-14z M2 5l3-3h14l-3 3 M16 15l3-3v-10', ...s })])
		default:
			return null
	}
}

export class ArchimateElementUtil extends ShapeUtil {
	static type = 'archimate-element'
	static props = { w: T.number, h: T.number, elementType: T.string, name: T.string, layer: T.string }

	getDefaultProps() {
		return { w: 160, h: 70, elementType: 'BusinessActor', name: '', layer: '' }
	}

	getGeometry(shape) {
		return new Rectangle2d({ width: shape.props.w, height: shape.props.h, isFilled: true })
	}

	component(shape) {
		const def = ELEMENTS[shape.props.elementType] ?? { layer: 'business', icon: null }
		return h(
			HTMLContainer,
			{
				style: {
					background: LAYER_FILL[shape.props.layer || def.layer],
					border: '1px solid #000',
					boxSizing: 'border-box',
					display: 'flex',
					alignItems: 'center',
					justifyContent: 'center',
					fontFamily: 'Arial, sans-serif',
					fontSize: 13,
					textAlign: 'center',
					padding: '4px 24px 4px 4px',
					position: 'relative',
				},
			},
			shape.props.name || shape.props.elementType,
			icon(def.icon)
		)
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
