export function createJsonCollectionService({ database, collection, repository }) {
  return {
    async list() {
      if (typeof repository?.findAll === 'function') {
        return repository.findAll()
      }

      return database.read(collection)
    },
  }
}
