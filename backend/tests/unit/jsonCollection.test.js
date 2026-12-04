import test from 'node:test'
import assert from 'node:assert/strict'
import { createJsonCollectionController } from '../../src/controllers/jsonCollection.controller.js'
import { createJsonCollectionService } from '../../src/services/jsonCollection.service.js'

test('JSON collection service reads from its repository when available', async () => {
  const records = [{ id: 'item-1' }]
  const service = createJsonCollectionService({
    database: { read: async () => assert.fail('database fallback should not be used') },
    collection: 'current-affairs',
    repository: { findAll: async () => records },
  })

  assert.equal(await service.list(), records)
})

test('JSON collection service falls back to the JSON database', async () => {
  const records = [{ id: 'item-1' }]
  let readCollection
  const service = createJsonCollectionService({
    database: {
      read: async (collection) => {
        readCollection = collection
        return records
      },
    },
    collection: 'previous-papers',
  })

  assert.equal(await service.list(), records)
  assert.equal(readCollection, 'previous-papers')
})

test('JSON collection controller returns service results in the API response shape', async () => {
  const records = [{ id: 'item-1' }]
  const controller = createJsonCollectionController({
    list: async () => records,
  })
  let responseBody

  await controller.list({}, {
    json: (body) => {
      responseBody = body
    },
  })

  assert.deepEqual(responseBody, { success: true, data: records })
})
