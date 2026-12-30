// body: { courseId, mssv }
import { ENROLLMENT_BUTTONS } from '~/data/schemas/enrollmentSchema'

export default defineEventHandler(async (event) => {
  const { email, domain } = await enrollmentContext(event, ENROLLMENT_BUTTONS.FAIL)
  const body = (await readBody(event)) || {}
  await rpcOrThrow(event, 'enrollment_change', {
    p_course_id: enrollmentCourseId(body.courseId), p_domain: domain,
    p_mssv: String(body.mssv || ''), p_fail: true, p_user: email,
  })
  return { ok: true }
})
