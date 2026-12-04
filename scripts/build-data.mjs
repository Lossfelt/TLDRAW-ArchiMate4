// Genererer src/board/model/relationships.js fra data/relationships.json.
// Board-scripts kan ikke importere JSON, så tabellen pakkes som en JS-modul.
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const root = new URL('..', import.meta.url)
const src = fileURLToPath(new URL('data/relationships.json', root))
const out = fileURLToPath(new URL('src/board/model/relationships.js', root))

export function render(table) {
	return (
		'// GENERERT av scripts/build-data.mjs fra data/relationships.json. Ikke rediger.\n' +
		`export default ${JSON.stringify(table)}\n`
	)
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
	const table = JSON.parse(readFileSync(src, 'utf8'))
	writeFileSync(out, render(table))
	console.log(`Skrev ${out} (${Object.keys(table).length} elementtyper)`)
}
