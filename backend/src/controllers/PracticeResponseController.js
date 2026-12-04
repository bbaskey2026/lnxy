import { ApiResponse } from '../utils/ApiResponse.js'

export class PracticeResponseController {
  constructor(practiceResponseService) {
    this.practiceResponseService = practiceResponseService
  }

  list = async (req, res) => res.json(ApiResponse.success(
    await this.practiceResponseService.listForUser(req.user.id),
  ))

  submit = async (req, res) => res.status(201).json(ApiResponse.success(
    await this.practiceResponseService.submitForUser(req.user.id, req.validatedBody),
  ))
}
