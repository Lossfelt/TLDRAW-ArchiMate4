// Punktet der linjen fra boksens sentrum mot `toward` krysser boksens kant.
export function clipToBox(box, toward) {
	const cx = box.x + box.w / 2
	const cy = box.y + box.h / 2
	const dx = toward.x - cx
	const dy = toward.y - cy
	if (dx === 0 && dy === 0) return { x: cx, y: cy }
	const sx = dx === 0 ? Infinity : box.w / 2 / Math.abs(dx)
	const sy = dy === 0 ? Infinity : box.h / 2 / Math.abs(dy)
	const s = Math.min(sx, sy)
	return { x: cx + dx * s, y: cy + dy * s }
}

export function center(box) {
	return { x: box.x + box.w / 2, y: box.y + box.h / 2 }
}
