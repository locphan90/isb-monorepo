// Xóa mềm một khóa chưa có học viên. body: { id, domain }. Quyền: menu Create Course + nút delete.
import { COURSE_MENU_KEY, COURSE_BUTTONS } from '~/data/schemas/courseSchema'

export default defineEventHandler(async (event) => {
  const { email } = await requireAdminAccess(event, COURSE_MENU_KEY, COURSE_BUTTONS.DELETE)
  const body = (await readBody(event)) || {}
  const id = parseCourseId(body.id)
  const domain = await resolveSubjectDomain(event, email, body.domain)
  await loadCourseRow(event, id, domain)
  await rpcOrThrow(event, 'delete_course', { p_course_id: id, p_user: email })
  return { ok: true }
})
