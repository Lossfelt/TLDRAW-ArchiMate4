// Koblingshåndtak som i draw.io: dra fra et element, slipp på et annet (velg relasjon)
// eller på tomt canvas (velg nytt element, deretter relasjon).
import { useEditor, useValue, stopEventPropagation } from 'tldraw'
import { createElement as h, useState, useEffect } from 'react'
import { forwardWheel } from './wheel.js'
import { ELEMENT_SHAPE } from '../shapes/elementShape.js'
import { menuAtom } from '../state.js'
import { ConnectMenu } from './connectMenu.js'

const HANDLE = 14
const SIDES = [
	['n', 0.5, 0],
	['e', 1, 0.5],
	['s', 0.5, 1],
	['w', 0, 0.5],
]
const BLUE = '#2f80ed'
const GRACE_MS = 300

function viewportRect(editor, shape) {
	const b = editor.getShapePageBounds(shape)
	const tl = editor.pageToViewport({ x: b.x, y: b.y })
	const br = editor.pageToViewport({ x: b.x + b.w, y: b.y + b.h })
	return { id: shape.id, x: tl.x, y: tl.y, w: br.x - tl.x, h: br.y - tl.y }
}

function useHandleTarget(editor) {
	return useValue(
		'archimate.connectTarget',
		() => {
			if (!editor.isIn('select.idle') || menuAtom.get()) return null
			const hovered = editor.getHoveredShapeId() && editor.getShape(editor.getHoveredShapeId())
			const shape = [hovered, editor.getOnlySelectedShape()].find((s) => s?.type === ELEMENT_SHAPE)
			return shape ? viewportRect(editor, shape) : null
		},
		[editor]
	)
}

function elementAt(editor, page, exceptId) {
	return editor.getShapeAtPoint(page, { hitInside: true, filter: (s) => s.type === ELEMENT_SHAPE && s.id !== exceptId })
}

export function Connector() {
	const editor = useEditor()
	const target = useHandleTarget(editor)
	const menu = useValue('archimate.menu', () => menuAtom.get(), [])
	const [drag, setDrag] = useState(null)
	// Håndtakene skal ikke forsvinne på vei fra shapen til håndtaket: hold dem mens
	// pekeren er over et håndtak, og en kort stund etter at shapen mister hover.
	const [held, setHeld] = useState(null)
	const [sticky, setSticky] = useState(null)
	const key = target && `${target.id}|${target.x}|${target.y}|${target.w}|${target.h}`
	useEffect(() => {
		if (target) return setSticky(target)
		const t = setTimeout(() => setSticky(null), GRACE_MS)
		return () => clearTimeout(t)
	}, [key])
	// Hold fast i elementet, ikke skjermposisjonen: regn ut plasseringen på nytt når
	// kameraet endres (scrolling og zoom), ellers blir håndtakene stående igjen.
	const rectId = (drag?.rect ?? held ?? target ?? sticky)?.id
	const rect = useValue(
		'archimate.connectRect',
		() => {
			const s = rectId && editor.getShape(rectId)
			return s ? viewportRect(editor, s) : null
		},
		[editor, rectId]
	)

	const toViewport = (e) => editor.pageToViewport(editor.screenToPage({ x: e.clientX, y: e.clientY }))
	const onDown = (e) => {
		stopEventPropagation(e)
		try { e.currentTarget.setPointerCapture(e.pointerId) } catch {}
		const to = toViewport(e)
		setDrag({ rect, to, hover: null })
	}
	const onMove = (e) => {
		if (!drag) return
		const page = editor.screenToPage({ x: e.clientX, y: e.clientY })
		const hit = elementAt(editor, page, drag.rect.id)
		setDrag({ ...drag, to: toViewport(e), hover: hit ? viewportRect(editor, hit) : null })
	}
	const onUp = (e) => {
		if (!drag) return
		const page = editor.screenToPage({ x: e.clientX, y: e.clientY })
		const to = toViewport(e)
		const source = rect ?? drag.rect
		setDrag(null)
		setHeld(null)
		const hit = elementAt(editor, page, source.id)
		if (hit) return menuAtom.set({ kind: 'relation', x: to.x, y: to.y, sourceId: source.id, targetId: hit.id })
		const cx = source.x + source.w / 2
		const cy = source.y + source.h / 2
		if (Math.hypot(to.x - cx, to.y - cy) < Math.max(source.w, source.h) / 2 + 10) return
		menuAtom.set({ kind: 'element', x: to.x, y: to.y, sourceId: source.id, page })
	}

	// Små shapes (junctions): legg håndtakene rett utenfor kanten, så de ikke dekker hverandre.
	const pad = rect && Math.min(rect.w, rect.h) < 40 ? HANDLE / 2 : 0
	const handles =
		rect &&
		SIDES.map(([key, fx, fy]) =>
			h('div', {
				key,
				title: 'Dra for å koble',
				onPointerDown: onDown,
				onWheel: forwardWheel(editor),
				onPointerMove: onMove,
				onPointerUp: onUp,
				onPointerEnter: () => setHeld(rect),
				onPointerLeave: () => !drag && setHeld(null),
				style: {
					position: 'absolute', left: rect.x + rect.w * fx - HANDLE / 2 + (fx - 0.5) * 2 * pad, top: rect.y + rect.h * fy - HANDLE / 2 + (fy - 0.5) * 2 * pad,
					width: HANDLE, height: HANDLE, borderRadius: HANDLE, background: BLUE, opacity: drag ? 0.3 : 0.85,
					border: '2px solid #fff', boxSizing: 'border-box', cursor: 'crosshair', pointerEvents: 'all', touchAction: 'none',
				},
			})
		)

	const line =
		drag &&
		rect &&
		h(
			'svg',
			{ style: { position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none', overflow: 'visible' } },
			h('line', { x1: rect.x + rect.w / 2, y1: rect.y + rect.h / 2, x2: drag.to.x, y2: drag.to.y, stroke: BLUE, strokeWidth: 2, strokeDasharray: '6 4' }),
			drag.hover && h('rect', { x: drag.hover.x - 3, y: drag.hover.y - 3, width: drag.hover.w + 6, height: drag.hover.h + 6, fill: 'none', stroke: BLUE, strokeWidth: 2 })
		)

	return h('div', { style: { position: 'absolute', inset: 0, pointerEvents: 'none' } }, line, handles, menu && h(ConnectMenu, { editor, menu }))
}
