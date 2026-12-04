import { CrudController } from './CrudController.js'
import { ApiResponse } from '../utils/ApiResponse.js'
export class LectureController extends CrudController {
  constructor(lectureService, progressService) {
    super(lectureService)
    this.progressService = progressService
  }

  listProgress = async (req, res) => res.json(ApiResponse.success(await this.progressService.listForUser(req.user.id)))
  updateProgress = async (req, res) => res.json(ApiResponse.success(
    await this.progressService.updateForUser(req.user.id, req.params.lectureId, req.validatedBody),
  ))
}
