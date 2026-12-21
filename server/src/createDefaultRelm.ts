import type * as Y from "yjs"
import { importEntities, importWorldDoc } from "relm-common"
import { getSyncedYDoc } from "./getSyncedYDoc.js"
import { Relm } from "./db/index.js"

const delay = (ms) => new Promise((done) => setTimeout(done, ms))

export async function createDefaultRelm(content: any, relmName = "default") {
  // Anonymous users can visit the default relm
  const newRelm = await Relm.createRelm({
    relmName,
    publicPermissions: ["read", "access"],
  })

  if (!newRelm) {
    throw new Error("unable to create default relm")
  }

  const newRelmDoc: Y.Doc = await getSyncedYDoc(newRelm.permanentDocId)

  importWorldDoc(content, newRelmDoc)

  await delay(2000)
  return newRelm
}

const repairedDocs = new Set<string>()

// Repair an already-existing default/kola world in place: guarantee a valid
// default entryway above the ground and restore any missing world entities.
// Idempotent and cached per doc so it costs nothing after the first request.
export async function ensureDefaultRelmContent(relm: any, content: any) {
  if (!relm?.permanentDocId || repairedDocs.has(relm.permanentDocId)) return
  const doc: Y.Doc = await getSyncedYDoc(relm.permanentDocId)
  const entryways = doc.getMap("entryways") as Y.Map<Array<number>>
  const current = entryways.get("default")
  const valid = Array.isArray(current) && current.length === 3 && current.every((n) => Number.isFinite(n)) && current[1] >= 0
  if (!valid) entryways.set("default", content.entryways.default)

  const yentities = doc.getArray("entities") as Y.Array<any>
  const existingIds = new Set<string>()
  yentities.forEach((e: any) => { try { existingIds.add(e.get("id")) } catch {} })
  const missing = content.entities.filter((e: any) => !existingIds.has(e.id))
  if (missing.length) importEntities(missing, doc)
  repairedDocs.add(relm.permanentDocId)
}
