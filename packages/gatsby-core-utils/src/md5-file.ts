import { createMD5 } from "hash-wasm"
import * as fs from "fs-extra"

type Hasher = Awaited<ReturnType<typeof createMD5>>

// Reuse a single hasher across all files — on Node 24, createMD5() per file
// exhausts WASM memory with large datasets. The queue serialises access.
let _md5HasherPromise: Promise<Hasher> | null = null
let _md5HasherQueue: Promise<void> = Promise.resolve()

const getMd5Hasher = (): Promise<Hasher> => {
  if (!_md5HasherPromise) {
    _md5HasherPromise = createMD5().catch(err => {
      _md5HasherPromise = null
      throw err
    })
  }
  return _md5HasherPromise
}

const queueMd5Work = <T>(work: () => Promise<T>): Promise<T> => {
  const next = _md5HasherQueue.then(work, work)
  _md5HasherQueue = next.then(
    () => {},
    () => {}
  )
  return next
}

/**
 * Create a MD5 hash from a given filePath
 * @param filePath Absolute path to the file
 * @returns MD5 hash in hex format
 */
export const md5File = async (filePath: string): Promise<string> => {
  const data = await fs.readFile(filePath)
  return queueMd5Work(async () => {
    const md5hasher = await getMd5Hasher()
    md5hasher.init()
    md5hasher.update(data)
    return md5hasher.digest(`hex`)
  })
}
