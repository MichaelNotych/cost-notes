// Moves the page's clock so "today" is a fixed day, while time keeps running.
//
// A frozen clock (mockdate, fake timers without advancing) breaks Vue: it stamps bubbling events
// with Date.now() and skips parent handlers attached at the same instant, so clicks get lost.
const RealDate = Date

let target = null
let offset = 0

function ShiftedDate(...args) {
	if (!new.target) return new RealDate(ShiftedDate.now()).toString()
	return args.length ? new RealDate(...args) : new RealDate(ShiftedDate.now())
}
ShiftedDate.prototype = RealDate.prototype
ShiftedDate.now = () => RealDate.now() + offset
ShiftedDate.parse = RealDate.parse
ShiftedDate.UTC = RealDate.UTC

export function setToday(date) {
	const time = new RealDate(date).getTime()
	// Re-anchor only when the day changes, so the clock never jumps back between stories
	if (time === target) return
	target = time
	offset = time - RealDate.now()
	globalThis.Date = ShiftedDate
}
