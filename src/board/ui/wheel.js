// Håndtak over lerretet (InFrontOfTheCanvas) fanger hjul-eventene, så tldraw verken
// scroller eller zoomer når pekeren står over dem. Send hjulet videre til lerretet.
export function forwardWheel(editor) {
	return (e) => {
		const canvas = editor.getContainer().querySelector('.tl-canvas')
		if (!canvas) return
		const { deltaX, deltaY, deltaZ, deltaMode, clientX, clientY, ctrlKey, shiftKey, altKey, metaKey } = e.nativeEvent ?? e
		canvas.dispatchEvent(
			new WheelEvent('wheel', { deltaX, deltaY, deltaZ, deltaMode, clientX, clientY, ctrlKey, shiftKey, altKey, metaKey, bubbles: true, cancelable: true })
		)
	}
}
