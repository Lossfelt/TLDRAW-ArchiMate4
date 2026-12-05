// Eksport til Open Group Exchange Format 3.1 (for Archi og andre verktøy).
//   node scripts/export-exchange.mjs <fil.tldraw|fil.tldr> [ut.xml]
// Uten ut-fil skrives XML-en ved siden av fila med endelsen .xml.
import { writeFileSync } from 'node:fs'
import { basename, extname } from 'node:path'
import { readRecords } from './lib/tldrawFile.mjs'
import { toExchange } from '../src/convert/exchangeExport.js'

const [file, outFile = file?.replace(/\.tldr(aw)?$/i, '') + '.xml'] = process.argv.slice(2)
if (!file) {
	console.error('Bruk: node scripts/export-exchange.mjs <fil.tldraw|fil.tldr> [ut.xml]')
	process.exit(2)
}
const name = basename(file, extname(file))
const { xml, report, counts } = toExchange(await readRecords(file), { name })
writeFileSync(outFile, xml)
console.log(`${outFile}: ${counts.elements} elementer, ${counts.relationships} relasjoner`)
for (const r of report) console.log(`  ${r.severity}: ${r.message}`)
