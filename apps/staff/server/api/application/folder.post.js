// Folder Google Drive của application: <StudentDoc của domain>/<năm hiện tại>/<ApplicationID>_<tên> (cùng kiểu app sinh viên và trang Student-Folder-Test). body: { id }
// StudentDoc khai ở packages/core/config/domains.js (domainFolders[domain].StudentDoc). Tạo nếu chưa có, có rồi thì trả lại.
// Domain = domain của hồ sơ (cột domain của tbl_student), không có thì domain đầu tiên của user; user phải thuộc domain đó (trừ SYS).
import { domainFolders } from '#core/config/domains'
import { APPLICATION_BUTTONS } from '~/data/schemas/applicationForm'

export default defineEventHandler(async (event) => {
  const access = await requireApplicationAccess(event, APPLICATION_BUTTONS.DRIVE)
  const body = (await readBody(event)) || {}
  const row = await loadApplicationRow(event, body.id, APPLICATION_BUTTONS.DRIVE)

  const userDomains = await loadUserDomains(event, access.email)
  const domain = String(row.domain || userDomains[0] || '')
  if (!access.isSuper && !userDomains.includes(domain)) throw createError({ statusCode: 403, statusMessage: 'DOMAIN_NOT_ALLOWED' })

  const rootFolderId = domainFolders[domain]?.StudentDoc
  if (!rootFolderId) throw createError({ statusCode: 400, statusMessage: 'APPLICATION_FOLDER_NOT_CONFIGURED' })

  return await createStudentFolder(event, {
    studentId: row.mssv,
    fullName: row.obj_json?.objProfile?.FullName,
    rootFolderId,
  })
})
