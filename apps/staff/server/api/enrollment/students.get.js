// Sinh viên của một khóa: ?courseId=
export default defineEventHandler(async (event) => {
  const { domain } = await enrollmentContext(event)
  const p_course_id = enrollmentCourseId(getQuery(event).courseId)
  return { students: await rpcOrThrow(event, 'enrollment_students', { p_course_id, p_domain: domain }) }
})
