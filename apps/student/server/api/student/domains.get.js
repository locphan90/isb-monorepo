// Các domain sinh viên đang đăng nhập được chọn => { current, domains: [{ domain, mssv, status }] }
export default defineEventHandler(async (event) => {
  const user = await requireStudentAccount(event)
  const domains = await rpcOrThrow(event, 'list_student_domains', { p_email: user.email })
  return { current: user.domain ?? null, domains }
})
