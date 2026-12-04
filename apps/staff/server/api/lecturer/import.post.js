// Import giảng viên từ file xuất của bảng MBA_Lecturer (.xlsx / .csv) vào tbl_lecturer. Dùng ở Test Page > Import Lecturer.
// Cần quyền menu Lecturer Profile (dữ liệu có CCCD, mã số thuế, ngân hàng). Người thao tác lấy từ session.
// Chạy lại nhiều lần được: giảng viên đã có (trùng email) bị bỏ qua, không ghi đè.
// Trả về: { total, created, skipped: [{ row, name, reason }] } (row = số dòng trong file).
import { LECTURER_MENU_KEY, LECTURER_IMPORT_MAX_ROWS, LECTURER_IMPORT_MAX_BYTES } from '~/data/schemas/lecturerSchema'
import { mapLegacyLecturer } from '~/data/transformers/lecturerImport'

const CONCURRENCY = 5

export default defineEventHandler(async (event) => {
  const { email: user } = await requireAdminAccess(event, LECTURER_MENU_KEY)

  const parts = await readMultipartFormData(event)
  const file = parts?.find((p) => p.name === 'file' && p.filename)
  if (!file) throw createError({ statusCode: 400, statusMessage: 'FILE_REQUIRED' })
  if (!/\.(xlsx|csv)$/i.test(file.filename)) throw createError({ statusCode: 400, statusMessage: 'FILE_TYPE_INVALID' })
  if (file.data.length > LECTURER_IMPORT_MAX_BYTES) throw createError({ statusCode: 413, statusMessage: 'FILE_TOO_LARGE' })

  const rows = await readLegacyLecturerRows(file.data, file.filename, LECTURER_IMPORT_MAX_ROWS)

  const skipped = []
  let created = 0

  const importOne = async ({ row, data }) => {
    const name = String(data.Lecturer ?? '').trim()
    const mapped = mapLegacyLecturer(data)
    if (mapped.skip || mapped.error) {
      skipped.push({ row, name, reason: mapped.skip || mapped.error })
      return
    }
    try {
      const p = parseLecturerBody(mapped.payload) // kiểm tra lại bằng đúng bộ kiểm tra của form Lecturer Profile
      await rpcOrThrow(event, 'save_lecturer', {
        p_id: null,
        p_email: p.email,
        p_full_name: p.fullName,
        p_type: p.type,
        p_highest_degree: p.highestDegree,
        p_contract_start: p.contractStart,
        p_contract_end: p.contractEnd,
        p_obj_json: p.objJson,
        p_user: user,
      })
      created++
    } catch (e) {
      const code = e?.statusMessage
      skipped.push({
        row,
        name,
        reason: code === 'EMAIL_DUPLICATED' ? 'A lecturer with this email already exists.' : `Could not be saved (${code || 'error'}).`,
      })
    }
  }

  // Ghi song song theo nhóm nhỏ để không quá chậm với vài trăm dòng
  for (let i = 0; i < rows.length; i += CONCURRENCY) {
    await Promise.all(rows.slice(i, i + CONCURRENCY).map(importOne))
  }

  skipped.sort((a, b) => a.row - b.row)
  return { total: rows.length, created, skipped }
})
