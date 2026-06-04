import { createMD5 } from "hash-wasm"

let _md5HasherPromise = null
let _md5HasherQueue = Promise.resolve()

const getMd5Hasher = () => {
  if (!_md5HasherPromise) {
    _md5HasherPromise = createMD5().catch(err => {
      _md5HasherPromise = null
      throw err
    })
  }
  return _md5HasherPromise
}

const queueMd5Work = work => {
  const next = _md5HasherQueue.then(work, work)
  _md5HasherQueue = next.then(() => {}, () => {})
  return next
}

const hashData = data => queueMd5Work(async () => {
  const hasher = await getMd5Hasher()
  hasher.init()
  hasher.update(data)
  return hasher.digest("hex")
})

const COUNT = 35_000

console.log(`Hashing ${COUNT} items with singleton WASM hasher on Node ${process.version}...`)

try {
  const results = await Promise.all(
    Array.from({ length: COUNT }, (_, i) => hashData(`content ${i}`))
  )
  console.log(`Done — ${results.length} hashes computed, no OOM.`)
} catch (err) {
  console.error(`Failed: ${err.message}`)
  process.exit(1)
}
