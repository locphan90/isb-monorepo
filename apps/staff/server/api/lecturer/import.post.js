// Import giảng viên từ file xuất của bảng MBA_Lecturer (.xlsx / .csv) vào tbl_lecturer. Dùng ở Test Page > Import Lecturer.
// Cần quyền menu Lecturer Profile (dữ liệu có CCCD, mã số thuế, ngân hàng). Người thao tác lấy từ session.
// Chạy lại nhiều lần được. Giảng viên đã có (trùng email) KHÔNG bị ghi đè hồ sơ, chỉ được bổ sung / làm mới 3 trường GDoc, Contracts, Docs
// (các trường nguồn có giá trị; trường trống ở file không xóa dữ liệu đang có). Không có gì để bổ sung thì bỏ qua dòng đó.
// Trả về: { total, created, updated, skipped: [{ row, name, reason }] } (row = số dòng trong file).
import { LECTURER_MENU_KEY, LECTURER_IMPORT_MAX_ROWS, LECTURER_IMPORT_MAX_BYTES } from '~/data/schemas/lecturerSchema'
import { mapLegacyLecturer } from '~/data/transformers/lecturerImport'
import { selectedDomain } from '../../utils/studentDomain'

const CONCURRENCY = 5
const LEGACY_FIELDS = ['GDoc', 'Contracts', 'Docs'] // trường được bổ sung cho giảng viên đã có

export default defineEventHandler(async (event) => {
  const { email: user } = await requireAdminAccess(event, LECTURER_MENU_KEY)
  const domain = await selectedDomain(event) // giảng viên mới import thuộc domain đang chọn

  const parts = await readMultipartFormData(event)
  const file = parts?.find((p) => p.name === 'file' && p.filename)
  if (!file) throw createError({ statusCode: 400, statusMessage: 'FILE_REQUIRED' })
  if (!/\.(xlsx|csv)$/i.test(file.filename)) throw createError({ statusCode: 400, statusMessage: 'FILE_TYPE_INVALID' })
  if (file.data.length > LECTURER_IMPORT_MAX_BYTES) throw createError({ statusCode: 413, statusMessage: 'FILE_TOO_LARGE' })

  const rows = await readLegacyLecturerRows(file.data, file.filename, LECTURER_IMPORT_MAX_ROWS)

  const skipped = []
  let created = 0
  let updated = 0

  // Đã có giảng viên trùng email: chỉ bổ sung GDoc / Contracts / Docs có giá trị trong file
  const updateExisting = async (row, name, email, objJson) => {
    const fields = {}
    for (const k of LEGACY_FIELDS) if (objJson[k] !== null && objJson[k] !== undefined) fields[k] = objJson[k]
    if (!Object.keys(fields).length) {
      skipped.push({ row, name, reason: 'A lecturer with this email already exists (nothing to update: GDoc, Contracts and Docs are empty).' })
      return
    }
    try {
      await rpcOrThrow(event, 'update_lecturer_legacy_fields', { p_email: email, p_fields: fields, p_user: user })
      updated++
    } catch (e) {
      skipped.push({ row, name, reason: `Could not be updated (${e?.statusMessage || 'error'}).` })
    }
  }

  const importOne = async ({ row, data }) => {
    const name = String(data.Lecturer ?? '').trim()
    const mapped = mapLegacyLecturer(data)
    if (mapped.skip || mapped.error) {
      skipped.push({ row, name, reason: mapped.skip || mapped.error })
      return
    }
    try {
      const p = parseLecturerBody(mapped.payload) // kiểm tra lại bằng đúng bộ kiểm tra của form Lecturer Profile
      const id = await rpcOrThrow(event, 'save_lecturer', {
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
      await setLecturerDomain(event, id, domain)
      created++
    } catch (e) {
      const code = e?.statusMessage
      if (code === 'EMAIL_DUPLICATED') {
        await updateExisting(row, name, mapped.payload.email, mapped.payload.objJson)
        return
      }
      skipped.push({ row, name, reason: `Could not be saved (${code || 'error'}).` })
    }
  }

  // Ghi song song theo nhóm nhỏ để không quá chậm với vài trăm dòng
  for (let i = 0; i < rows.length; i += CONCURRENCY) {
    await Promise.all(rows.slice(i, i + CONCURRENCY).map(importOne))
  }

  skipped.sort((a, b) => a.row - b.row)
  return { total: rows.length, created, updated, skipped }
})
