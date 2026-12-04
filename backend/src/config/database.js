import { fileURLToPath } from 'node:url'
import { JsonDatabase } from '../database/json/JsonDatabase.js'

const defaultDataDir = fileURLToPath(new URL('../database/json/data', import.meta.url))

export function createDatabase(customDir) {
  return new JsonDatabase(customDir || defaultDataDir)
}
