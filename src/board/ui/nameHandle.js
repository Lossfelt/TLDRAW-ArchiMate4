// Navnet på en markert relasjon kan dras med musen. Flyttingen lagres i nameOffset,
// relativt til midten av lengste segment, så navnet følger med når ruten endres.
// Dobbeltklikk redigerer navnet; «↺» flytter det tilbake.
import { useEditor, useValue, stopEventPropagation } from 'tldraw'
import { createElement as h, useState } from 'react'
import { forwardWheel } from './wheel.js'
import { RELATION_SHAPE } from '../shapes/relationShape.js'
import { nameBox } from '../shapes/relationName.js'

const BLUE = '#2f80ed'
const SNAP_PX = 6

function useNamedRelation(editor) {
	return useValue(
		'archimate.namedRelation',
		() => {
			if (!editor.isIn('select.idle')) return null
			const s = editor.getOnlySelectedShape()
			return s?.type === RELATION_SHAPE && s.props.name ? s : null
		},
		[editor]
	)
}

// Lås til 0 på hver akse nær utgangspunktet, så navnet lett havner tilbake på linjen.
const snap = (v, tol) => (Math.abs(v) < tol ? 0 : Math.round(v))

export function NameHandle() {
	const editor = useEditor()
	const selected = useNamedRelation(editor)
	const [drag, setDrag] = useState(null)
	const rel = drag ? editor.getShape(drag.id) : selected
	useValue('archimate.camera', () => editor.getCamera(), [editor])
	if (!rel) return null

	const b = nameBox(rel)
	const tl = editor.pageToViewport({ x: rel.x + b.x, y: rel.y + b.y })
	const zoom = editor.getZoomLevel()
	const page = (e) => editor.screenToPage({ x: e.clientX, y: e.clientY })
	const offset = rel.props.nameOffset ?? { x: 0, y: 0 }
	const setOffset = (nameOffset) => editor.updateShape({ id: rel.id, type: RELATION_SHAPE, props: { nameOffset } })

	const handle = h('div', {
		title: 'Dra for å flytte teksten, dobbeltklikk for å redigere',
		onPointerDown: (e) => {
			stopEventPropagation(e)
			if (e.button !== 0) return
			try {
				e.currentTarget.setPointerCapture(e.pointerId)
			} catch {}
			editor.markHistoryStoppingPoint('archimate-move-name')
			setDrag({ id: rel.id, start: page(e), base: offset })
		},
		onPointerMove: (e) => {
			if (!drag) return
			const p = page(e)
			const tol = SNAP_PX / zoom
			setOffset({ x: snap(drag.base.x + p.x - drag.start.x, tol), y: snap(drag.base.y + p.y - drag.start.y, tol) })
		},
		onPointerUp: () => setDrag(null),
		onWheel: forwardWheel(editor),
		onDoubleClick: (e) => {
			stopEventPropagation(e)
			editor.setEditingShape(rel.id)
			editor.setCurrentTool('select.editing_shape')
		},
		style: {
			position: 'absolute', left: tl.x, top: tl.y, width: b.w * zoom, height: b.h * zoom, boxSizing: 'border-box',
			border: `1px dashed ${BLUE}`, pointerEvents: 'all', cursor: 'move', touchAction: 'none',
		},
	})

	const moved = offset.x !== 0 || offset.y !== 0
	const reset =
		moved &&
		!drag &&
		h(
			'button',
			{
				title: 'Flytt teksten tilbake til linjen',
				onPointerDown: stopEventPropagation,
				onClick: () => setOffset({ x: 0, y: 0 }),
				style: {
					position: 'absolute', left: tl.x + b.w * zoom + 4, top: tl.y - 2, pointerEvents: 'all', fontSize: 11,
					padding: '0 5px', border: `1px solid ${BLUE}`, borderRadius: 4, background: '#fff', cursor: 'pointer',
				},
			},
			'↺'
		)

	return h('div', { style: { position: 'absolute', inset: 0, pointerEvents: 'none' } }, handle, reset)
}
