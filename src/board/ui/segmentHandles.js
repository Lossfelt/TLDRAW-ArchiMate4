// Håndtak midt på hvert segment av valgt relasjon: dra for å flytte segmentet.
// Knappen «Auto-rute» fjerner manuelle knekkpunkter.
import { useEditor, useValue, stopEventPropagation } from 'tldraw'
import { createElement as h, useState } from 'react'
import { RELATION_SHAPE, toPage } from '../shapes/relationShape.js'
import { segments } from '../model/route.js'
import { dragSegment, snapDelta } from '../model/manualRoute.js'

const SIZE = 10
const MIN_SCREEN_LEN = 24
const BLUE = '#2f80ed'
const SNAP_PX = 8

function useSelectedRelation(editor) {
	return useValue(
		'archimate.selectedRelation',
		() => {
			if (!editor.isIn('select.idle') && !editor.isIn('select.pointing_shape')) return null
			const s = editor.getOnlySelectedShape()
			return s?.type === RELATION_SHAPE ? s : null
		},
		[editor]
	)
}

export function SegmentHandles() {
	const editor = useEditor()
	const selected = useSelectedRelation(editor)
	const [drag, setDrag] = useState(null)
	const rel = drag ? editor.getShape(drag.id) : selected
	// Les kameraet reaktivt så håndtakene følger zoom og panorering.
	useValue('archimate.camera', () => editor.getCamera(), [editor])
	if (!rel) return null

	const pts = drag?.base ?? toPage(rel)
	const page = (e) => editor.screenToPage({ x: e.clientX, y: e.clientY })
	const vp = (p) => editor.pageToViewport(p)

	const handles = segments(pts).map((s, i) => {
		if (s.orient === 'd') return null
		const a = vp(s.p)
		const b = vp(s.q)
		if (Math.hypot(a.x - b.x, a.y - b.y) < MIN_SCREEN_LEN) return null
		const m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
		return h('div', {
			key: i,
			title: 'Dra for å flytte segmentet',
			onPointerDown: (e) => {
				stopEventPropagation(e)
				try {
					e.currentTarget.setPointerCapture(e.pointerId)
				} catch {}
				editor.markHistoryStoppingPoint('archimate-move-segment')
				setDrag({ id: rel.id, i, orient: s.orient, start: page(e), base: pts })
			},
			onPointerMove: (e) => {
				if (!drag || drag.i !== i) return
				const p = page(e)
				const raw = drag.orient === 'h' ? p.y - drag.start.y : p.x - drag.start.x
				const delta = snapDelta(drag.base, i, raw, SNAP_PX / editor.getZoomLevel())
				const waypoints = dragSegment(drag.base, i, delta)
				if (waypoints) editor.updateShape({ id: drag.id, type: RELATION_SHAPE, props: { waypoints } })
			},
			onPointerUp: () => setDrag(null),
			style: {
				position: 'absolute', left: m.x - SIZE / 2, top: m.y - SIZE / 2, width: SIZE, height: SIZE,
				background: '#fff', border: `2px solid ${BLUE}`, boxSizing: 'border-box', pointerEvents: 'all',
				cursor: s.orient === 'h' ? 'ns-resize' : 'ew-resize', touchAction: 'none',
			},
		})
	})

	const hasManual = rel.props.waypoints.length > 0
	const anchor = vp(pts[Math.floor((pts.length - 1) / 2)])
	const reset =
		hasManual &&
		!drag &&
		h(
			'button',
			{
				onPointerDown: stopEventPropagation,
				onClick: () => editor.updateShape({ id: rel.id, type: RELATION_SHAPE, props: { waypoints: [] } }),
				style: {
					position: 'absolute', left: anchor.x + 10, top: anchor.y + 10, pointerEvents: 'all', fontSize: 11,
					padding: '2px 6px', border: `1px solid ${BLUE}`, borderRadius: 4, background: '#fff', cursor: 'pointer',
				},
			},
			'Auto-rute'
		)

	return h('div', { style: { position: 'absolute', inset: 0, pointerEvents: 'none' } }, ...handles, reset)
}
