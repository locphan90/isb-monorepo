// body: { courseId, mssv } (một sinh viên) hoặc { courseId, klass, includeAll } (cả lớp) => { added, skipped }
import { ENROLLMENT_BUTTONS } from '~/data/schemas/enrollmentSchema'

export default defineEventHandler(async (event) => {
  const { email, domain } = await enrollmentContext(event, ENROLLMENT_BUTTONS.ENROLL)
  const body = (await readBody(event)) || {}
  const args = { p_course_id: enrollmentCourseId(body.courseId), p_domain: domain, p_user: email }
  const klass = String(body.klass || '').trim()
  if (klass) return await rpcOrThrow(event, 'enrollment_add_klass', { ...args, p_klass: klass, p_all: body.includeAll === true })
  const mssv = String(body.mssv || '').trim()
  if (!mssv) throwInvalid('Please select a student.')
  return await rpcOrThrow(event, 'enrollment_add', { ...args, p_mssv: [mssv] })
})
