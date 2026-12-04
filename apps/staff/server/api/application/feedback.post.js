// File Excel phản hồi application (mẫu Feedback_Application.xlsx). body: { id }. Quyền: menu Admission + nút print_feedback.
import { APPLICATION_BUTTONS } from '~/data/schemas/applicationForm'
import { buildFeedbackModel } from '~/data/transformers/applicationDocs'

export default defineEventHandler(async (event) => {
  await requireApplicationAccess(event, APPLICATION_BUTTONS.FEEDBACK)
  const body = (await readBody(event)) || {}
  const row = await loadApplicationRow(event, body.id, APPLICATION_BUTTONS.FEEDBACK)

  const model = buildFeedbackModel(row.mssv, row.obj_json)
  const file = await buildFeedbackWorkbook(model, await loadApplicationTemplate('feedback'))
  return sendXlsx(event, file, model.fileName)
})
