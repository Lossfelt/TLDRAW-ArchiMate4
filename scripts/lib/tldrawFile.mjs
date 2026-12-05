// Leser poster (records) fra en tldraw-fil uten avhengigheter.
//   .tldraw (tldraw Desktop): zip med db.sqlite, tabellen documents(id, state JSON)
//   .tldr (tldraw.com / SDK): JSON med { records: [...] }
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs'
import { join, extname } from 'node:path'
import { tmpdir } from 'node:os'
import { inflateRawSync } from 'node:zlib'

/** Alle filer i en zip som Map navn -> Buffer (lagret eller deflate, ikke zip64). */
export function readZip(buf) {
	let eocd = -1
	for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65557); i--) {
		if (buf.readUInt32LE(i) === 0x06054b50) {
			eocd = i
			break
		}
	}
	if (eocd < 0) throw new Error('Ikke en zip-fil (fant ikke sentralkatalogen)')
	const count = buf.readUInt16LE(eocd + 10)
	let p = buf.readUInt32LE(eocd + 16)
	const files = new Map()
	for (let n = 0; n < count; n++) {
		if (buf.readUInt32LE(p) !== 0x02014b50) throw new Error('Ødelagt sentralkatalog i zip')
		const method = buf.readUInt16LE(p + 10)
		const size = buf.readUInt32LE(p + 20)
		const nameLen = buf.readUInt16LE(p + 28)
		const extraLen = buf.readUInt16LE(p + 30)
		const commentLen = buf.readUInt16LE(p + 32)
		const local = buf.readUInt32LE(p + 42)
		const name = buf.toString('utf8', p + 46, p + 46 + nameLen)
		const start = local + 30 + buf.readUInt16LE(local + 26) + buf.readUInt16LE(local + 28)
		const raw = buf.subarray(start, start + size)
		if (method === 0) files.set(name, raw)
		else if (method === 8) files.set(name, inflateRawSync(raw))
		else throw new Error(`Ukjent komprimering ${method} for ${name}`)
		p += 46 + nameLen + extraLen + commentLen
	}
	return files
}

/** Poster fra db.sqlite i en .tldraw-fil. Krever node:sqlite (Node 22.13+). */
async function sqliteRecords(dbBuf) {
	const { DatabaseSync } = await import('node:sqlite')
	const dir = mkdtempSync(join(tmpdir(), 'archimate-lint-'))
	const file = join(dir, 'db.sqlite')
	writeFileSync(file, dbBuf)
	const db = new DatabaseSync(file, { readOnly: true })
	try {
		return db.prepare('SELECT state FROM documents').all().map((r) => JSON.parse(Buffer.from(r.state).toString('utf8')))
	} finally {
		db.close()
		rmSync(dir, { recursive: true, force: true })
	}
}

/** Leser alle poster fra en .tldraw- eller .tldr-fil. */
export async function readRecords(path) {
	const buf = readFileSync(path)
	if (extname(path).toLowerCase() === '.tldr' || buf[0] === 0x7b) {
		const json = JSON.parse(buf.toString('utf8'))
		if (!Array.isArray(json.records)) throw new Error('Fant ingen records i .tldr-fila')
		return json.records
	}
	const db = readZip(buf).get('db.sqlite')
	if (!db) throw new Error('Fant ikke db.sqlite i .tldraw-fila')
	return sqliteRecords(db)
}
