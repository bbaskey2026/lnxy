async function test() {
  await import('../src/server.js')
  await new Promise((r) => setTimeout(r, 2000))

  const res = await fetch('http://localhost:4000/api/courses')
  const json = await res.json()
  console.log('STATUS:', res.status)
  console.log('JSON:', json)
  process.exit(0)
}

test().catch(console.error)
