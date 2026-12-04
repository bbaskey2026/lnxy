import test from 'node:test'
import assert from 'node:assert/strict'
import { ExamCategoryModel, ExamStageModel, SubtopicModel } from '../../src/models/ExamStructureModel.js'
import { UserModel } from '../../src/models/UserModel.js'
import {
  createExamCategoryValidator,
  createExamStageValidator,
  createSubtopicValidator,
} from '../../src/validators/examStructure.validator.js'

test('exam category model creates a dynamic slug and defaults', () => {
  const category = ExamCategoryModel.create({ name: 'Odisha Government Examinations' })
  assert.equal(category.slug, 'odisha-government-examinations')
  assert.equal(category.isActive, true)
  assert.ok(category.id)
})

test('exam stage and subtopic validators enforce required relationships', () => {
  const stage = createExamStageValidator.safeParse({
    examId: 'exam-1',
    name: 'Tier 1',
  })
  assert.equal(stage.success, true)

  const subtopic = createSubtopicValidator.safeParse({
    topicId: 'topic-1',
    name: 'Coding Decoding',
  })
  assert.equal(subtopic.success, true)

  assert.equal(createExamCategoryValidator.safeParse({ name: 'A' }).success, false)
})

test('exam stage and subtopic models preserve parent identifiers', () => {
  const stage = ExamStageModel.create({ examId: 'exam-1', name: 'Tier 2' })
  const subtopic = SubtopicModel.create({ topicId: 'topic-1', name: 'Puzzles' })
  assert.equal(stage.examId, 'exam-1')
  assert.equal(subtopic.topicId, 'topic-1')
})

test('student target preferences support legacy and multiple targets', () => {
  const legacy = UserModel.create({ name: 'Student', email: 'student@example.com', targetExam: 'SSC CGL' }, 'hash')
  assert.deepEqual(legacy.targetExams, ['SSC CGL'])
  assert.equal(legacy.primaryTargetExam, 'SSC CGL')

  const multiple = UserModel.create({
    name: 'Student',
    email: 'student2@example.com',
    targetExams: ['SSC CGL', 'OPSC ASO'],
    primaryTargetExam: 'OPSC ASO',
  }, 'hash')
  assert.deepEqual(multiple.targetExams, ['SSC CGL', 'OPSC ASO'])
  assert.equal(multiple.primaryTargetExam, 'OPSC ASO')
})
