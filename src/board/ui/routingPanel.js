// Rutingpanel nede til venstre: en knapp som viser om rutingen er automatisk, og som foldes ut
// til et panel ved hover. Handlingene går via globalThis.ArchiMate4 (laget i main.js), siden
// config.js og main.js er hver sin modulgraf.
import { useEditor, useValue, stopEventPropagation } from 'tldraw'
import { createElement as h, useState } from 'react'

const BOX = {
	position: 'absolute', left: 8, bottom: 52, background: '#fff', border: '1px solid #ccc', borderRadius: 8,
	fontFamily: 'Arial, sans-serif', fontSize: 12, pointerEvents: 'all', boxShadow: '0 1px 4px rgba(0,0,0,.15)',
}
const BTN = {
	display: 'block', width: '100%', textAlign: 'left', fontSize: 12, padding: '5px 8px', margin: '4px 0 0',
	border: '1px solid #aaa', borderRadius: 4, background: '#fff', cursor: 'pointer',
}
const HINT = { color: '#666', fontSize: 11, margin: '2px 0 0' }

const api = () => globalThis.ArchiMate4

export function RoutingPanel() {
	const editor = useEditor()
	const [open, setOpen] = useState(false)
	const auto = useValue('archimate.autoRoute', () => editor.getDocumentSettings().meta?.archimateAutoRoute !== false, [editor])
	const canRoute = Boolean(api()?.routePage) && api()?.autoRoute !== undefined
	const label = `Ruting: ${auto ? 'automatisk' : 'manuell'}`

	const run = (fn) => () => {
		try {
			fn()
		} catch (e) {
			console.warn(e)
		}
	}

	if (!open) {
		return h('div', { style: { ...BOX, padding: '5px 9px', cursor: 'default' }, onMouseEnter: () => setOpen(true), onPointerDown: stopEventPropagation }, label)
	}
	return h(
		'div',
		{ style: { ...BOX, padding: '8px 10px', width: 230 }, onMouseLeave: () => setOpen(false), onPointerDown: stopEventPropagation, onWheel: stopEventPropagation },
		h('label', { style: { display: 'flex', alignItems: 'center', gap: 6, fontWeight: 'bold', cursor: 'pointer' } },
			h('input', { type: 'checkbox', checked: auto, disabled: !canRoute, onChange: run(() => api().autoRoute(!auto)) }),
			'Automatisk ruting'
		),
		h('div', { style: HINT }, auto
			? 'Hele siden rutes når du slipper et element. Mens du drar, rutes bare relasjonene til det.'
			: 'Linjene beholder formen. Bare endene følger med når du flytter elementer.'),
		h('button', { style: BTN, disabled: !canRoute, onClick: run(() => api().routePage()), title: 'Ruter alle relasjoner som ikke er justert for hånd. Ctrl+Z angrer.' }, 'Rut auto-relasjoner på nytt'),
		h('button', { style: BTN, disabled: !canRoute, onClick: run(() => api().routePage({ all: true })), title: 'Fjerner også manuelle knekkpunkter og ruter alt. Ctrl+Z angrer.' }, 'Rut alle relasjoner på nytt'),
		!canRoute && h('div', { style: HINT }, 'Bare verten for et delt lerret kan rute.')
	)
}
