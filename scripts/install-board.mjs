// Installerer src/board i et board i tldraw Desktop.
//   node scripts/install-board.mjs <docnavn-del | doc-id>
//   node scripts/install-board.mjs --create <navn> [--dir <mappe>]
import { findDoc, installBoard, createDoc } from './lib/tldrawServer.mjs'

async function main() {
	const args = process.argv.slice(2)
	let doc
	if (args[0] === '--create') {
		const dirIdx = args.indexOf('--dir')
		doc = await createDoc(args[1], dirIdx > 0 ? args[dirIdx + 1] : undefined)
	} else if (args[0]) {
		doc = await findDoc(args[0])
	} else {
		throw new Error('Bruk: install-board.mjs <docnavn | doc-id> | --create <navn> [--dir <mappe>]')
	}

	await installBoard(doc)
	console.log(`doc-id: ${doc.id}`)
}

main().catch((e) => {
	console.error(e.message)
	process.exit(1)
})
