import crypto from 'node:crypto'

function toSnakeCase(str) {
  return str.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`)
}

function toCamelCase(str) {
  return str.replace(/_([a-z0-9])/g, (_, letter) => letter.toUpperCase())
}

export class PostgresRepository {
  constructor(pool, tableName) {
    this.pool = pool
    this.tableName = tableName
  }

  _toRow(data) {
    const row = {}
    for (const [key, val] of Object.entries(data)) {
      const col = toSnakeCase(key)
      if (val !== undefined && typeof val === 'object' && val !== null && !(val instanceof Date)) {
        row[col] = JSON.stringify(val)
      } else {
        row[col] = val
      }
    }
    return row
  }

  _fromRow(row) {
    if (!row) return null
    const obj = {}
    for (const [col, val] of Object.entries(row)) {
      const key = toCamelCase(col)
      if (val instanceof Date) {
        obj[key] = val.toISOString()
      } else if (typeof val === 'string' && (val.startsWith('{') || val.startsWith('['))) {
        try {
          obj[key] = JSON.parse(val)
        } catch {
          obj[key] = val
        }
      } else {
        obj[key] = val
      }
    }
    return obj
  }

  async findAll(filters = {}) {
    const conditions = []
    const values = []
    let counter = 1

    for (const [key, value] of Object.entries(filters)) {
      if (value !== undefined && value !== null && value !== '') {
        const col = toSnakeCase(key)
        conditions.push(`"${col}" = $${counter++}`)
        values.push(value)
      }
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : ''
    const query = `SELECT * FROM "${this.tableName}" ${whereClause} ORDER BY created_at DESC`
    const { rows } = await this.pool.query(query, values)
    return rows.map((r) => this._fromRow(r))
  }

  async findById(id) {
    const query = `SELECT * FROM "${this.tableName}" WHERE id = $1 LIMIT 1`
    const { rows } = await this.pool.query(query, [id])
    if (rows.length === 0) return null
    return this._fromRow(rows[0])
  }

  async create(record) {
    const id = record.id || crypto.randomUUID()
    const now = new Date().toISOString()
    const toInsert = {
      ...record,
      id,
      createdAt: record.createdAt || now,
      updatedAt: record.updatedAt || now,
    }

    const row = this._toRow(toInsert)
    const columns = Object.keys(row)
    const placeholders = columns.map((_, i) => `$${i + 1}`)
    const values = Object.values(row)

    const query = `
      INSERT INTO "${this.tableName}" (${columns.map((c) => `"${c}"`).join(', ')})
      VALUES (${placeholders.join(', ')})
      RETURNING *
    `
    const { rows } = await this.pool.query(query, values)
    return this._fromRow(rows[0])
  }

  async update(id, changes) {
    const now = new Date().toISOString()
    const toUpdate = { ...changes, updatedAt: now }
    delete toUpdate.id
    delete toUpdate.createdAt

    const row = this._toRow(toUpdate)
    const columns = Object.keys(row)
    if (columns.length === 0) return this.findById(id)

    const setClauses = columns.map((col, i) => `"${col}" = $${i + 1}`)
    const values = Object.values(row)
    values.push(id)

    const query = `
      UPDATE "${this.tableName}"
      SET ${setClauses.join(', ')}
      WHERE id = $${values.length}
      RETURNING *
    `
    const { rows } = await this.pool.query(query, values)
    if (rows.length === 0) return null
    return this._fromRow(rows[0])
  }

  async delete(id) {
    const query = `DELETE FROM "${this.tableName}" WHERE id = $1`
    const result = await this.pool.query(query, [id])
    return (result.rowCount ?? 0) > 0
  }

  async replaceAll(records) {
    const client = await this.pool.connect()
    try {
      await client.query('BEGIN')
      await client.query(`DELETE FROM "${this.tableName}"`)
      for (const rec of records) {
        const row = this._toRow(rec)
        const columns = Object.keys(row)
        const placeholders = columns.map((_, i) => `$${i + 1}`)
        const values = Object.values(row)
        await client.query(
          `INSERT INTO "${this.tableName}" (${columns.map((c) => `"${c}"`).join(', ')}) VALUES (${placeholders.join(', ')})`,
          values,
        )
      }
      await client.query('COMMIT')
    } catch (err) {
      await client.query('ROLLBACK')
      throw err
    } finally {
      client.release()
    }
  }
}
