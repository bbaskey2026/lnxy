import { connectPostgres } from '../src/database/postgres/connection.js'
import { initializePostgresSchema } from '../src/database/postgres/initSchema.js'

const pool = await connectPostgres(console)
await initializePostgresSchema(pool, console)

const res = await pool.query(`
  SELECT column_name, data_type 
  FROM information_schema.columns 
  WHERE table_name='courses' 
  ORDER BY ordinal_position
`)
console.log('\nCourses table columns:')
res.rows.forEach(r => console.log(`  ${r.column_name}: ${r.data_type}`))
await pool.end()
process.exit(0)
