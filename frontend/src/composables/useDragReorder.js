import { onBeforeUnmount, readonly, shallowRef } from 'vue'

/**
 * Drag-to-reorder for a vertical list, with pointer events so it works with mouse and touch.
 *
 * The list itself doesn't change while dragging: the dragged row follows the pointer and the
 * rows it passes slide out of the way. On release `onReorder(from, to)` is called once.
 *
 * Usage: register each row element with `setRowRef(index)`, call `start(index, event)` from a
 * drag handle's `pointerdown`, and bind `rowStyle(index)` on each row.
 */
export function useDragReorder({ onReorder }) {
	const rows = []
	const dragIndex = shallowRef(null)
	const targetIndex = shallowRef(null)
	const offset = shallowRef(0)

	// Measured when a drag starts
	let rects = []
	let startY = 0

	const setRowRef = (index) => (el) => {
		rows[index] = el
	}

	/** Where the dragged row would land if released at `dy` */
	function indexAt(dy) {
		const from = dragIndex.value
		const center = rects[from].top + dy + rects[from].height / 2
		let to = from
		for (let i = 0; i < rects.length; i++) {
			const mid = rects[i].top + rects[i].height / 2
			if (i < from && center < mid) return i
			if (i > from && center > mid) to = i
		}
		return to
	}

	function onMove(event) {
		offset.value = event.clientY - startY
		targetIndex.value = indexAt(offset.value)
	}

	function stop(commit) {
		const from = dragIndex.value
		const to = targetIndex.value
		dragIndex.value = null
		targetIndex.value = null
		offset.value = 0
		window.removeEventListener('pointermove', onMove)
		window.removeEventListener('pointerup', onUp)
		window.removeEventListener('pointercancel', onCancel)
		if (commit && from !== null && to !== null && from !== to) onReorder(from, to)
	}

	const onUp = () => stop(true)
	const onCancel = () => stop(false)

	function start(index, event) {
		if (event.button !== 0 || dragIndex.value !== null) return
		event.preventDefault()
		rects = rows.filter(Boolean).map((el) => el.getBoundingClientRect())
		startY = event.clientY
		dragIndex.value = index
		targetIndex.value = index
		window.addEventListener('pointermove', onMove)
		window.addEventListener('pointerup', onUp)
		window.addEventListener('pointercancel', onCancel)
	}

	/** Inline style for row `index` during a drag */
	function rowStyle(index) {
		const from = dragIndex.value
		if (from === null) return undefined
		if (index === from) {
			return { transform: `translateY(${offset.value}px)`, position: 'relative', zIndex: 10 }
		}
		const to = targetIndex.value
		// Rows between the old and new place shift by the dragged row's height plus the gap
		const shift = rects[from].height + Math.abs(rects[1]?.top - rects[0]?.bottom || 0)
		let dy = 0
		if (from < to && index > from && index <= to) dy = -shift
		if (from > to && index < from && index >= to) dy = shift
		return { transform: `translateY(${dy}px)`, transition: 'transform 150ms ease' }
	}

	onBeforeUnmount(() => stop(false))

	return {
		dragIndex: readonly(dragIndex),
		setRowRef,
		start,
		rowStyle,
	}
}
