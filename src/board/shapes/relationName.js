// Navnet på en relasjon: tegnes midt på det lengste segmentet, med hvit bakgrunn over linjen,
// og redigeres i et tekstfelt på samme sted (dobbeltklikk på relasjonen).
import { stopEventPropagation } from 'tldraw'
import { createElement as h } from 'react'
import { labelAnchor } from '../model/route.js'

const NAME_FONT = 12
const NAME_LINE = 14

/** Midten av navnet (shape-koordinater): midt på lengste segment, pluss eventuell flytting. */
export function nameAnchor(shape) {
	const a = labelAnchor(shape.props.points)
	const o = shape.props.nameOffset ?? { x: 0, y: 0 }
	return { x: a.x + o.x, y: a.y + o.y }
}

/** Linjer, ankerpunkt og boks (shape-koordinater) for navnet. */
export function nameBox(shape) {
	const lines = shape.props.name.split('\n')
	const a = nameAnchor(shape)
	const w = Math.max(...lines.map((l) => l.length)) * NAME_FONT * 0.58 + 8
	const hgt = lines.length * NAME_LINE + 4
	return { lines, a, x: a.x - w / 2, y: a.y - hgt / 2, w, h: hgt }
}

/** SVG for navnet (også ved eksport). */
export function nameLabel(shape, color) {
	const b = nameBox(shape)
	const top = b.a.y - ((b.lines.length - 1) * NAME_LINE) / 2
	return h(
		'g',
		null,
		h('rect', { x: b.x, y: b.y, width: b.w, height: b.h, fill: '#fff', opacity: 0.9 }),
		h('text', { fill: color, fontSize: NAME_FONT, fontFamily: 'Arial', textAnchor: 'middle', dominantBaseline: 'central' },
			...b.lines.map((l, i) => h('tspan', { key: i, x: b.a.x, y: top + i * NAME_LINE }, l)))
	)
}

/** Tekstfelt for navnet. Samme oppførsel som navnefeltet på elementene (se elementShape.js). */
export function nameEditor(editor, shape) {
	const a = nameAnchor(shape)
	const done = () => {
		editor.setEditingShape(null)
		editor.setCurrentTool('select.idle')
	}
	const focus = (el) => {
		if (!el || el.dataset.focused) return
		el.dataset.focused = '1'
		setTimeout(() => {
			el.focus()
			el.select()
		}, 30)
	}
	const rows = Math.max(1, shape.props.name.split('\n').length)
	return h('textarea', {
		ref: focus,
		defaultValue: shape.props.name,
		rows,
		placeholder: 'Navn',
		onPointerDown: stopEventPropagation,
		onChange: (e) => editor.updateShape({ id: shape.id, type: shape.type, props: { name: e.currentTarget.value } }),
		onKeyDown: (e) => {
			if (e.key === 'Escape' || (e.key === 'Enter' && !e.shiftKey)) {
				e.preventDefault()
				done()
			}
		},
		style: {
			position: 'absolute', left: a.x - 80, top: a.y - (rows * NAME_LINE) / 2 - 3, width: 160, resize: 'none',
			font: `${NAME_FONT}px Arial`, lineHeight: `${NAME_LINE}px`, textAlign: 'center', background: '#fff',
			border: '1px solid #888', borderRadius: 3, padding: 2, pointerEvents: 'all', outline: 'none', overflow: 'hidden',
		},
	})
}
