// Hàm THUẦN cho báo cáo "Print MOET" (nút Print MOET ở Academic Admin > Create Course): xác định module của môn thuộc khóa
// và môn còn lại của module đó. Không import Vue / Nuxt / Supabase nên cả server lẫn test đều dùng được (import tương đối PHẢI có đuôi .js).
import { SUBJECT_MODULES } from '../schemas/subjectSchema.js'

const str = (v) => String(v ?? '').trim()

// Điểm MOET = điểm môn này * hệ số + điểm môn còn lại * hệ số của môn đó (làm tròn 2 số lẻ). Thiếu một trong hai điểm thì null.
// Báo cáo tính bằng SQL (server/utils/reports/courseMoet.js); hàm này là bản JS cùng công thức để kiểm thử.
export const moetTotal = (ownTotal, ownCoef, partnerTotal, partnerCoef) => {
  if (ownTotal == null || partnerTotal == null) return null
  const v = Number(ownTotal) * Number(ownCoef ?? 1) + Number(partnerTotal) * Number(partnerCoef ?? 1)
  return Math.round(v * 100) / 100
}

// subjectRows: [{ subj_code, obj_json }] của domain đang chọn (môn đang dùng); courseName: 'LSI_Q426_T1'.
// Mã môn là phần đứng trước '_Q' của tên khóa (cùng cách Course Schedule / Exam list khớp khóa với môn).
// -> { ok: true, subjCode, module, partnerCode }  hoặc  { ok: false, message } (thông báo tiếng Anh cho người dùng)
// Module có đúng MỘT môn còn lại (module = 2 môn, vd hệ số 0.4 + 0.6); khác một thì không tính được điểm MOET.
export const resolveMoetModule = (subjectRows, courseName) => {
  const rows = Array.isArray(subjectRows) ? subjectRows : []
  const own = rows.filter((r) => str(r.subj_code) && str(courseName).startsWith(`${str(r.subj_code)}_Q`))
  if (!own.length) return { ok: false, message: 'The subject of this course was not found in this domain.' }
  const subjCode = str(own[0].subj_code)
  const moduleName = own.map((r) => str(r.obj_json?.Module)).find((m) => SUBJECT_MODULES.includes(m)) || ''
  if (!moduleName) {
    return { ok: false, message: `Subject ${subjCode} does not belong to a module (${SUBJECT_MODULES.join(', ')}). Set its Module in the Subject form first.` }
  }
  const partners = [...new Set(
    rows.filter((r) => str(r.obj_json?.Module) === moduleName && str(r.subj_code) !== subjCode).map((r) => str(r.subj_code)),
  )]
  if (partners.length !== 1) {
    return {
      ok: false,
      message: partners.length
        ? `Module ${moduleName} has ${partners.length + 1} subjects (${[subjCode, ...partners].join(', ')}); MOET needs exactly 2 subjects per module.`
        : `Module ${moduleName} has no other subject besides ${subjCode}. Set the Module of the other subject in the Subject form first.`,
    }
  }
  return { ok: true, subjCode, module: moduleName, partnerCode: partners[0] }
}
