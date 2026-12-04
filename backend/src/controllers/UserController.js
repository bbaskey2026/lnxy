import { ApiResponse } from '../utils/ApiResponse.js'
import { ApiError } from '../utils/ApiError.js'

export class UserController {
  constructor(userService) {
    this.userService = userService
  }

  list = async (req, res) => res.json(ApiResponse.success(await this.userService.list()))
  getById = async (req, res) => {
    if (req.user.role === 'student' && req.params.userId !== req.user.id) {
      throw new ApiError('You can only access your own profile', 403, 'AUTHORIZATION_ERROR')
    }
    res.json(ApiResponse.success(await this.userService.getById(req.params.userId)))
  }
  update = async (req, res) => {
    if (req.user.role === 'student' && req.params.userId !== req.user.id) {
      throw new ApiError('You can only update your own profile', 403, 'AUTHORIZATION_ERROR')
    }
    const changes = { ...req.validatedBody }
    if (req.user.role === 'student') {
      delete changes.role
      delete changes.status
    }
    res.json(ApiResponse.success(await this.userService.update(req.params.userId, changes)))
  }
  delete = async (req, res) => {
    await this.userService.delete(req.params.userId)
    res.json(ApiResponse.message('User deleted successfully'))
  }
}
