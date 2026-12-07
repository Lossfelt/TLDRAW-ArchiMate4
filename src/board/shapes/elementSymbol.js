// Lite symbol for en elementtype (22x16), til menyer: ikonet på en flis i domenefargen,
// eller en miniatyr av omrisset for typer som kjennes igjen på formen (uten ikon).
import { createElement as h } from 'react'
import { typeDef, fillFor } from '../model/elements.js'
import { outlinePath, innerPath } from '../model/outlines.js'
import { iconParts } from './icons.js'

const W = 22
const H = 16
const LINE = { stroke: '#000', strokeWidth: 1, fill: 'none' }

function outlineMini(kind, fill) {
	// Junctions er små sirkler; resten tegnes i hele flisen med litt luft.
	const [w, hgt, dx, dy] = kind === 'junction' ? [10, 10, 6, 3] : [W - 2, H - 2, 1, 1]
	const inner = innerPath(kind, w, hgt)
	return h(
		'g',
		{ transform: `translate(${dx} ${dy})` },
		h('path', { d: outlinePath(kind, w, hgt), ...LINE, fill, strokeDasharray: kind === 'grouping' ? '3 1.5' : undefined }),
		inner && h('path', { d: inner, ...LINE })
	)
}

export function ElementSymbol({ elementType, layer, style }) {
	const def = typeDef(elementType)
	const fill = fillFor(elementType, layer)
	const body = def?.icon
		? [h('rect', { key: 'b', x: 0.5, y: 0.5, width: W - 1, height: H - 1, rx: 2, fill, stroke: '#999' }), ...iconParts(def.icon)]
		: [h('g', { key: 'o' }, outlineMini(def?.outline ?? 'rect', fill))]
	return h('svg', { width: W, height: H, viewBox: `0 0 ${W} ${H}`, style: { flex: 'none', ...style } }, ...body)
}
