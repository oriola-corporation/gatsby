import { createMD5 } from "hash-wasm"

const COUNT = 35_000

console.log(`Creating ${COUNT} concurrent WASM instances on Node ${process.version}...`)

try {
  await Promise.all(Array.from({ length: COUNT }, () => createMD5()))
  console.log("Done — no OOM. Try increasing COUNT or reducing --memory.")
} catch (err) {
  console.error(`Failed: ${err.message}`)
  process.exit(1)
}
