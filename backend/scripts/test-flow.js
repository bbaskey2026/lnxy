async function testFlow() {
  await import('../src/server.js')
  await new Promise((r) => setTimeout(r, 2000))

  const loginRes = await fetch('http://localhost:4000/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'livestudent@example.com', password: 'password123' }),
  }).then((r) => r.json())

  console.log('HTTP LOGIN SUCCESS:', loginRes.success, loginRes.data?.user?.email)

  const token = loginRes.data?.accessToken
  if (!token) {
    console.error('Failed to get token:', loginRes)
    process.exit(1)
  }

  const allCoursesRes = await fetch('http://localhost:4000/api/courses').then((r) => r.json())
  console.log('ALL COURSES AVAILABLE:', allCoursesRes.data?.length)
  console.log('CATEGORIES:', [...new Set(allCoursesRes.data?.map((c) => c.category))])

  const enrolledRes = await fetch('http://localhost:4000/api/courses/enrolled', {
    headers: { Authorization: `Bearer ${token}` },
  }).then((r) => r.json())

  console.log('STUDENT ENROLLED COURSES COUNT:', enrolledRes.data?.length)
  console.log('ENROLLED LIST:', enrolledRes.data)

  process.exit(0)
}

testFlow().catch((e) => {
  console.error(e)
  process.exit(1)
})
