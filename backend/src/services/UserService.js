import { UserModel } from '../models/UserModel.js'
import { ApiError } from '../utils/ApiError.js'

export function createUserService(userRepository) {
  const getById = async (id) => {
    const user = await userRepository.findById(id)
    if (!user) throw new ApiError('User not found', 404, 'NOT_FOUND')
    return UserModel.normalize(user)
  }

  return {
    list: async () => (await userRepository.findAll()).map(UserModel.normalize),
    getById,
    update: async (id, dto) => {
      await getById(id)
      return UserModel.normalize(await userRepository.update(id, dto))
    },
    delete: async (id) => {
      await getById(id)
      await userRepository.delete(id)
    },
  }
}
