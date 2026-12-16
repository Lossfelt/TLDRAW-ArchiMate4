// Multiplicity på relasjonsendene (ArchiMate 4): hvor mange instanser som er tillatt i
// hver ende. Gyldig: et positivt heltall n, * (som 0..*) eller n..m med m > n eller m = *.
// Gjelder ikke enden som er koblet til en junction.

/** Prop på relasjonen for hver ende (terminal i bindingen). */
export const MULT_PROP = { start: 'sourceMult', end: 'targetMult' }

export const MULT_HINT = 'n, * eller n..m, for eksempel 1, 0..1, 1..* eller *'

/** Tom streng betyr ingen multiplicity og er gyldig. */
export function isMultiplicity(value) {
	const s = String(value ?? '').trim()
	if (s === '' || s === '*' || /^[1-9]\d*$/.test(s)) return true
	const m = s.match(/^(\d+)\.\.(\d+|\*)$/)
	return !!m && (m[2] === '*' || Number(m[2]) > Number(m[1]))
}
