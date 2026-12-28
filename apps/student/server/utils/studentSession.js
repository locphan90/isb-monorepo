// Ghi phiên cho domain đã chọn. replaceUserSession: không trộn dữ liệu của domain trước (mssv, folder Drive).
export const signInDomain = async (event, account, record) => {
  event.context.studentDomain = record.domain
  // Tạo/tìm folder Drive của hồ sơ này (lỗi chỉ ghi log, không chặn đăng nhập)
  const studentFolderId = await prepareStudentFolder(event, account.email)
  const { studentFolderId: _old, ...rest } = account
  await replaceUserSession(event, {
    user: { ...rest, domain: record.domain, mssv: record.mssv, ...(studentFolderId ? { studentFolderId } : {}) },
  })
}
