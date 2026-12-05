// Lint av ArchiMate-modeller i tldraw-filer.
//   node scripts/lint.mjs <fil.tldraw|fil.tldr> [...] [--json] [--verbose]
// Exit-kode: 0 uten feil, 1 med feil (error), 2 hvis en fil ikke kan leses.
// --verbose viser også info (utledede relasjoner). --json skriver funnene som JSON.
import { basename } from 'node:path'
import { readRecords } from './lib/tldrawFile.mjs'
import { lintRecords } from '../src/board/model/lint.js'
import TABLE from '../src/board/model/relationships.js'

const MARK = { error: 'feil', warning: 'advarsel', info: 'info' }

async function lintFile(path) {
	const records = await readRecords(path)
	const pages = new Map(records.filter((r) => r.typeName === 'page').map((p) => [p.id, p.name]))
	const findings = lintRecords(TABLE, records).map((f) => ({ ...f, page: pages.get(f.pageId) ?? f.pageId }))
	return { file: path, findings }
}

function printText({ file, findings }, verbose) {
	const shown = findings.filter((f) => verbose || f.severity !== 'info')
	const count = (s) => findings.filter((f) => f.severity === s).length
	console.log(`${basename(file)}: ${count('error')} feil, ${count('warning')} advarsler, ${count('info')} info`)
	for (const page of new Set(shown.map((f) => f.page))) {
		console.log(`  Side «${page}»`)
		for (const f of shown.filter((x) => x.page === page)) {
			console.log(`    ${MARK[f.severity].padEnd(8)} ${f.code.padEnd(22)} ${f.message}  [${f.shapeId}]`)
		}
	}
}

async function main() {
	const args = process.argv.slice(2)
	const files = args.filter((a) => !a.startsWith('--'))
	const json = args.includes('--json')
	const verbose = args.includes('--verbose')
	if (!files.length) {
		console.error('Bruk: node scripts/lint.mjs <fil.tldraw|fil.tldr> [...] [--json] [--verbose]')
		process.exit(2)
	}
	const results = []
	for (const file of files) {
		try {
			results.push(await lintFile(file))
		} catch (err) {
			console.error(`${file}: kunne ikke lese fila: ${err.message}`)
			process.exit(2)
		}
	}
	if (json) console.log(JSON.stringify(results, null, 2))
	else results.forEach((r) => printText(r, verbose))
	process.exit(results.some((r) => r.findings.some((f) => f.severity === 'error')) ? 1 : 0)
}

main()
