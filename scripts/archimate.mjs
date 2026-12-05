// Gjør lerretet du sist var i, i tldraw Desktop, til et ArchiMate-diagram: installerer
// biblioteket der, eller oppdaterer det hvis versjonen er eldre. Det som alt er tegnet, blir liggende.
//   node scripts/archimate.mjs
// Startes vanligvis fra snarveien som scripts/windows/install-shortcut.ps1 lager.
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { call, installBoard } from './lib/tldrawServer.mjs'

const SRC_PALETTE = fileURLToPath(new URL('../src/board/ui/palette.js', import.meta.url))
const version = (file) => readFileSync(file, 'utf8').match(/LIB_VERSION = '([^']+)'/)?.[1]

async function main() {
	const docs = await call('POST', '/api/search', 'return await api.getDocs()')
	const doc = docs[0]
	if (!doc) throw new Error('Ingen lerreter er åpne i tldraw.')
	if (doc.ownership !== 'local') throw new Error(`«${doc.name}» er et delt lerret fra en annen maskin. Bare verten kan installere biblioteket.`)

	const ws = await call('POST', `/api/doc/${doc.id}/script-workspace`, {})
	const installed = join(ws.scriptDir, 'ui', 'palette.js')
	const ours = existsSync(installed)
	if (!ws.isDefaultScript && !ours) throw new Error(`«${doc.name}» har et annet board-script. Det blir ikke overskrevet.`)

	const want = version(SRC_PALETTE)
	if (ours && version(installed) === want) {
		console.log(`«${doc.name}» er allerede et ArchiMate-diagram (v${want}).`)
		return
	}
	await installBoard(doc)
	console.log(`«${doc.name}» er nå et ArchiMate-diagram (v${want}).`)
	if (!doc.filePath) console.log('Lerretet er ikke lagret ennå. Lagre det med Ctrl+S.')
}

main().catch((e) => {
	console.error(e.message)
	process.exit(1)
})
