// Omriss for elementene i boksnotasjon, som SVG-stier. Ren logikk: brukes både av
// komponenten, eksporten (toSvg) og markeringsrammen (Path2D godtar SVG-stier).
const r = (v) => Math.round(v * 100) / 100
const ROUND = 10
const OCT = 10

export const OUTLINE_KINDS = ['rect', 'rounded', 'oct', 'ellipse', 'cloud', 'object', 'product', 'deliverable', 'grouping', 'junction', 'note']

const objectBand = (h) => Math.min(16, h * 0.25)

// Fanen på Grouping vokser med navnet: først i bredden (opp til hele elementet),
// så i høyden med flere linjer. Tekstbredden anslås (fet Arial 13 px), litt i overkant.
const TAB_CHAR = 13 * 0.62
const TAB_LINE = 13 * 1.2
const TAB_PAD = 12

/** Antall linjer teksten brytes til innenfor width (ord først, lange ord deles). */
export function lineCount(text, width) {
	const max = Math.max(1, Math.floor(width / TAB_CHAR))
	let n = 0
	for (const para of text.split('\n')) {
		let len = 0
		n++
		for (const word of para.split(/\s+/).filter(Boolean)) {
			const need = len ? len + 1 + word.length : word.length
			if (need <= max) len = need
			else if (word.length <= max) (n++, (len = word.length))
			else {
				n += Math.ceil((len ? len + 1 + word.length : word.length) / max) - 1
				len = word.length % max || max
			}
		}
	}
	return n
}

export function groupingTab(w, h, label = '') {
	const longest = Math.max(0, ...label.split('\n').map((l) => l.length))
	const tw = Math.min(w, Math.max(Math.min(w * 0.6, 140), longest * TAB_CHAR + TAB_PAD))
	const n = lineCount(label, tw - TAB_PAD)
	const th = n <= 1 ? Math.min(20, h * 0.4) : 20 + (n - 1) * TAB_LINE
	return { tw, th: Math.min(h, th) }
}
const wave = (h) => Math.min(10, h * 0.15)
const fold = (w, h) => Math.min(14, w / 4, h / 4)

// Sky i en 100x60-boks, skalert til w x h.
const CLOUD = [
	[25, 56], [6, 57, 1, 36, 16, 30], [9, 13, 34, 4, 46, 13], [54, 0, 80, 3, 81, 17],
	[99, 18, 101, 44, 86, 49], [86, 60, 63, 62, 56, 55], [46, 62, 31, 62, 25, 56],
]

function cloud(w, h) {
	const sx = w / 100
	const sy = h / 60
	const pt = (x, y) => `${r(x * sx)} ${r(y * sy)}`
	const [[x0, y0], ...curves] = CLOUD
	return `M${pt(x0, y0)}` + curves.map(([a, b, c, d, e, f]) => `C${pt(a, b)} ${pt(c, d)} ${pt(e, f)}`).join('') + 'Z'
}

/** Ytre omriss som SVG-sti. */
export function outlinePath(kind, w, h, label = '') {
	switch (kind) {
		case 'rounded': {
			const k = Math.min(ROUND, w / 2, h / 2)
			return `M${k} 0H${r(w - k)}A${k} ${k} 0 0 1 ${w} ${k}V${r(h - k)}A${k} ${k} 0 0 1 ${r(w - k)} ${h}H${k}A${k} ${k} 0 0 1 0 ${r(h - k)}V${k}A${k} ${k} 0 0 1 ${k} 0Z`
		}
		case 'oct': {
			const c = Math.min(OCT, w / 4, h / 4)
			return `M0 ${c}L${c} 0H${r(w - c)}L${w} ${c}V${r(h - c)}L${r(w - c)} ${h}H${c}L0 ${r(h - c)}Z`
		}
		case 'ellipse':
		case 'junction':
			return `M0 ${r(h / 2)}A${r(w / 2)} ${r(h / 2)} 0 1 0 ${w} ${r(h / 2)}A${r(w / 2)} ${r(h / 2)} 0 1 0 0 ${r(h / 2)}Z`
		case 'cloud':
			return cloud(w, h)
		case 'deliverable': {
			const k = wave(h)
			return `M0 0H${w}V${r(h - k)}C${r(w * 0.75)} ${r(h - 3 * k)} ${r(w * 0.25)} ${r(h + k)} 0 ${r(h - k)}Z`
		}
		case 'grouping': {
			const { tw, th } = groupingTab(w, h, label)
			return `M0 0H${r(tw)}V${r(th)}H${w}V${h}H0Z`
		}
		case 'note': {
			const k = fold(w, h)
			return `M0 0H${r(w - k)}L${w} ${r(k)}V${h}H0Z`
		}
		default:
			return `M0 0H${w}V${h}H0Z`
	}
}

/** Indre linjer (topplinje i objekt, fane i produkt og grouping), eller null. */
export function innerPath(kind, w, h, label = '') {
	if (kind === 'object') return `M0 ${r(objectBand(h))}H${w}`
	if (kind === 'note') {
		const k = fold(w, h)
		return `M${r(w - k)} 0V${r(k)}H${w}`
	}
	if (kind === 'product') return `M0 ${r(objectBand(h))}H${r(w / 2)}V0`
	if (kind === 'grouping') {
		const { tw, th } = groupingTab(w, h, label)
		return `M0 ${r(th)}H${r(tw)}`
	}
	return null
}

/**
 * Hvor navnet står: innrykk fra kantene (px) og justering.
 * align 'center' = midt i boksen, 'top-left' = i fanen (grouping).
 */
export function labelBox(kind, w, h, hasIcon, container = false, label = '') {
	const side = hasIcon ? 26 : 6
	// Elementer med nestede barn har navnet øverst, så barna ikke dekker det.
	if (container && kind !== 'grouping' && kind !== 'junction') {
		const top = kind === 'object' || kind === 'product' ? objectBand(h) + 2 : 4
		return { top, right: side, bottom: 4, left: 6, align: 'top' }
	}
	switch (kind) {
		case 'object':
		case 'product':
			return { top: objectBand(h) + 2, right: 6, bottom: 4, left: 6, align: 'center' }
		case 'grouping': {
			const tab = groupingTab(w, h, label)
			return { top: 0, right: w - tab.tw, bottom: h - tab.th, left: 6, align: 'top-left' }
		}
		case 'junction':
			return { top: h + 2, right: -60, bottom: -20, left: -60, align: 'below' }
		case 'ellipse':
		case 'cloud':
			return { top: h * 0.15, right: w * 0.15, bottom: h * 0.15, left: w * 0.15, align: 'center' }
		case 'deliverable':
			return { top: 4, right: 6, bottom: 2 * wave(h), left: 6, align: 'center' }
		default:
			return { top: 4, right: side, bottom: 4, left: 6, align: 'center' }
	}
}
