import { ApiResponse } from '../utils/ApiResponse.js'

export function createJsonCollectionController(service) {
  return {
    list: async (_req, res) => {
      res.json(ApiResponse.success(await service.list()))
    },
  }
}
