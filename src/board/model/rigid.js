// Relasjoner som flyttes i sin helhet: når begge endene er flyttet like langt (for eksempel
// når flere elementer dras sammen), skal ruten og knekkpunktene flytte med, ikke tøyes. Ren logikk.

/** Legger en forflytning til et element. `null` betyr at elementet ikke bare er flyttet (resize, reparent). */
export function addDelta(deltas, id, d) {
	if (!deltas.has(id)) deltas.set(id, d && { ...d })
	else {
		const cur = deltas.get(id)
		deltas.set(id, cur && d ? { dx: cur.dx + d.dx, dy: cur.dy + d.dy } : null)
	}
}

const same = (a, b) => Math.abs(a.dx - b.dx) < 0.01 && Math.abs(a.dy - b.dy) < 0.01

/**
 * @param deltas Map elementId → {dx, dy} | null (forflytning i sidekoordinater)
 * @param relations [{id, sourceId, targetId}]
 * @returns Map relId → {dx, dy} for relasjonene der begge endene er flyttet like langt
 */
export function rigidShifts(deltas, relations) {
	const out = new Map()
	for (const r of relations) {
		const a = deltas.get(r.sourceId)
		const b = deltas.get(r.targetId)
		if (a && b && same(a, b) && (a.dx || a.dy)) out.set(r.id, a)
	}
	return out
}

/** Flytter en liste med punkter. */
export const shiftPoints = (points, d) => points.map((p) => ({ x: p.x + d.dx, y: p.y + d.dy }))
