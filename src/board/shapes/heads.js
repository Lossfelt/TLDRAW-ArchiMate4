// Relasjonshoder med spissen i (0,0), pekende i +x. Roteres av kalleren.
import { createElement as h } from 'react'

const PATHS = {
	arrowOpen: { d: 'M-10 -5L0 0L-10 5', fill: 'none' },
	arrowOpenSmall: { d: 'M-7 -4L0 0L-7 4', fill: 'none' },
	halfArrow: { d: 'M-10 -5L0 0', fill: 'none' },
	arrowFilled: { d: 'M-10 -5L0 0L-10 5z', fill: 'stroke' },
	triangleFilled: { d: 'M-12 -6L0 0L-12 6z', fill: 'stroke' },
	triangleHollow: { d: 'M-14 -7L0 0L-14 7z', fill: '#fff' },
	diamondFilled: { d: 'M0 0L-8 -5L-16 0L-8 5z', fill: 'stroke' },
	diamondHollow: { d: 'M0 0L-8 -5L-16 0L-8 5z', fill: '#fff' },
}

export function head(kind, color = '#000') {
	const k = { stroke: color, strokeWidth: 1.2 }
	if (kind === 'dot') return h('circle', { cx: -3, cy: 0, r: 3, fill: color, ...k })
	const p = PATHS[kind]
	if (!p) return null
	return h('path', { d: p.d, fill: p.fill === 'stroke' ? color : p.fill, ...k })
}
