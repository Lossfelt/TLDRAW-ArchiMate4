// Kall mot den lokale serveren i tldraw Desktop, og installasjon av board-scriptet.
import { readFileSync, readdirSync, mkdirSync, copyFileSync, statSync } from 'node:fs'
import { join, dirname, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { homedir } from 'node:os'

const ROOT = fileURLToPath(new URL('../..', import.meta.url))
export const BOARD_SRC = join(ROOT, 'src', 'board')

function server() {
	const appData = process.env.APPDATA ?? join(homedir(), 'AppData', 'Roaming')
	const file = join(appData, 'tldraw', 'server.json')
	try {
		const { port, token } = JSON.parse(readFileSync(file, 'utf8'))
		return { base: `http://localhost:${port}`, token }
	} catch {
		throw new Error(`Fant ikke ${file}. Kjører tldraw Desktop?`)
	}
}

export async function call(method, path, body) {
	const { base, token } = server()
	const res = await fetch(base + path, {
		method,
		headers: { authorization: `Bearer ${token}`, 'content-type': typeof body === 'string' ? 'text/plain' : 'application/json' },
		body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body),
	})
	const json = await res.json()
	if (!json.success) throw new Error(`${method} ${path}: ${json.error}`)
	return json.result
}

export async function findDoc(query) {
	const docs = await call('POST', '/api/search', 'return await api.getDocs()')
	const hits = docs.filter((d) => d.id === query || d.name.toLowerCase().includes(query.toLowerCase()))
	if (hits.length !== 1) {
		const names = docs.map((d) => `  ${d.name} (${d.ownership})`).join('\n')
		throw new Error(`Fant ${hits.length} treff for "${query}". Åpne dokumenter:\n${names}`)
	}
	if (hits[0].ownership !== 'local') throw new Error(`${hits[0].name} er ikke lokalt eid; kan ikke installere script.`)
	return hits[0]
}

export function listFiles(dir) {
	return readdirSync(dir).flatMap((name) => {
		const p = join(dir, name)
		return statSync(p).isDirectory() ? listFiles(p) : [p]
	})
}

async function waitApplied(docId) {
	for (let i = 0; i < 30; i++) {
		const s = await call('GET', `/api/doc/${docId}/script-status`)
		if (s.state === 'applied') return s
		if (s.state === 'error') throw new Error(`Script feilet: ${s.lastApplyError}\nLogg: ${s.errorLogPath}`)
		await new Promise((r) => setTimeout(r, 500))
	}
	throw new Error('Tidsavbrudd: scriptet ble ikke applied innen 15 s')
}

/** Kopierer src/board inn i dokumentets script-mappe og venter til scriptet kjører. */
export async function installBoard(doc) {
	const ws = await call('POST', `/api/doc/${doc.id}/script-workspace`, {})
	const files = listFiles(BOARD_SRC)
	for (const f of files) {
		const dest = join(ws.scriptDir, relative(BOARD_SRC, f))
		mkdirSync(dirname(dest), { recursive: true })
		copyFileSync(f, dest)
	}
	console.log(`Kopierte ${files.length} filer til ${ws.scriptDir}`)

	await new Promise((r) => setTimeout(r, 800))
	await waitApplied(doc.id)
	if (doc.filePath) await call('POST', `/api/doc/${doc.id}/exec`, 'await helpers.saveDoc()')
	console.log(`Installert i ${doc.name}${doc.filePath ? ` (${doc.filePath})` : ' (ikke lagret: dokumentet har ingen fil)'}`)
}

/** Oppretter et nytt .tldraw-dokument. */
export const createDoc = (name, directory) => call('POST', '/api/docs/create', directory ? { name, directory: directory.replaceAll('\\', '/') } : { name })
