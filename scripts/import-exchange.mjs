// Import av Open Group Exchange Format (fra Archi og andre verktøy) til et nytt board.
//   node scripts/import-exchange.mjs <modell.xml> [--name <navn>] [--dir <mappe>] [--dry-run]
// Oppretter <navn>.tldraw i tldraw Desktop (må kjøre), installerer biblioteket og legger
// hvert view inn som en side. --dry-run viser bare rapporten, uten appen.
import { readFileSync } from 'node:fs'
import { basename, extname } from 'node:path'
import { fromExchange } from '../src/convert/exchangeImport.js'
import { call, createDoc, installBoard } from './lib/tldrawServer.mjs'

const args = process.argv.slice(2)
const opt = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined)
const file = args.find((a, i) => !a.startsWith('--') && !['--name', '--dir'].includes(args[i - 1]))
if (!file) {
	console.error('Bruk: node scripts/import-exchange.mjs <modell.xml> [--name <navn>] [--dir <mappe>] [--dry-run]')
	process.exit(2)
}

const plan = fromExchange(readFileSync(file, 'utf8'))
const shapes = plan.pages.reduce((n, p) => n + p.shapes.length, 0)
console.log(`${plan.name}: ${plan.counts.elements} elementer, ${plan.counts.relationships} relasjoner, ${plan.counts.views} views (${shapes} shapes)`)
for (const r of plan.report) console.log(`  ${r.severity}: ${r.message}`)
if (args.includes('--dry-run')) process.exit(0)
if (!plan.pages.length) {
	console.error('Modellen har ingen views, så det er ingenting å tegne.')
	process.exit(1)
}

// Kjøres i boardet: sider, shapes (foreldre før barn) og bindinger. Hver side vises én gang
// så biblioteket ruter relasjonene, og den tomme startsiden fjernes.
const code = `
const plan = ${JSON.stringify(plan.pages)};
const before = editor.getPages().map((p) => p.id);
for (const { page } of plan) editor.createPage({ id: page.id, name: page.name });
editor.run(() => {
	editor.createShapes(plan.flatMap((p) => p.shapes));
	editor.createBindings(plan.flatMap((p) => p.bindings));
});
for (const { page } of plan) {
	editor.setCurrentPage(page.id);
	await new Promise((r) => setTimeout(r, 300));
}
for (const id of before) if (!editor.getPageShapeIds(id).size) editor.deletePage(id);
// tldraw gir nye sider unike navn; sett navnene fra viewene etter at startsiden er borte.
for (const { page } of plan) editor.updatePage({ id: page.id, name: page.name });
editor.setCurrentPage(plan[0].page.id);
editor.zoomToFit();
await helpers.saveDoc();
return { pages: editor.getPages().length, shapes: editor.getCurrentPageShapes().length };
`

const name = opt('--name') ?? basename(file, extname(file))
const doc = await createDoc(name, opt('--dir'))
await installBoard(doc)
const result = await call('POST', `/api/doc/${doc.id}/exec`, code)
console.log(`Importert til ${doc.filePath ?? doc.name}: ${result.pages} sider`)
console.log(`Kjør lint: npm run lint -- "${doc.filePath}"`)
