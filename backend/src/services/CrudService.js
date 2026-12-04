import { ApiError } from '../utils/ApiError.js'

export function createCrudService(repository, model, resourceName = 'Resource') {
  const getById = async (id) => {
    const record = await repository.findById(id)
    if (!record) throw new ApiError(`${resourceName} not found`, 404, 'NOT_FOUND')
    return record
  }

  return {
    list: (filters = {}) => repository.findAll(filters),
    getById,
    create: (dto) => repository.create(model.create(dto)),
    update: async (id, dto) => {
      await getById(id)
      const updated = await repository.update(id, dto)
      if (!updated) throw new ApiError(`${resourceName} not found`, 404, 'NOT_FOUND')
      return updated
    },
    delete: async (id) => {
      await getById(id)
      await repository.delete(id)
    },
  }
}
