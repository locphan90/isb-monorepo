// Các Rate hợp lệ của một môn tại một quý, dùng cho form Create Course (xem trước) và khi tạo khóa (kiểm tra lại, chụp giá trị).
// Loại môn lấy từ tbl_subject ở DB (hàm SQL get_course_rate), không tin client; danh sách Rate lấy từ list_rates của domain.
// Giai đoạn Rate được phép trùng nhau nên có thể có nhiều Rate hợp lệ. => { subjectType, rates: [{ id, subjectType, rate, validFrom, validThru }] }
import { matchingRates } from '~/data/transformers/courseRules'

export const loadCourseRates = async (event, { domain, prg, subjCode, quarter }) => {
  const info = await rpcOrThrow(event, 'get_course_rate', {
    p_domain: domain, p_prg: prg, p_subj_code: subjCode, p_quarter: quarter,
  })
  const subjectType = String(info?.subjectType || '')
  if (!subjectType) return { subjectType: '', rates: [] }
  const rows = await rpcOrThrow(event, 'list_rates', { p_domain: domain })
  return { subjectType, rates: matchingRates(rows ?? [], subjectType, quarter) }
}

// ── Rate cho hộp thoại Edit course ──────────────────────────────────────────────────────────────────────────────
// tbl_course chỉ chụp các Rate đã chọn lúc tạo khóa (obj_rate) và không lưu loại môn / quý, nên khi sửa khóa phải suy ra lại:
//   - mã môn là phần đầu tên khóa (<mã môn>_Q<quý><năm>_<lớp>), loại môn lấy từ tbl_subject của domain (giống lúc tạo khóa);
//   - quý lấy từ tên khóa (Q426 -> 2026Q4), không có thì từ ngày bắt đầu khóa.
// Trả về { subjectType, quarter, rates } với rates = các Rate hợp lệ của loại môn đó tại quý đó (giống danh sách ở form tạo khóa);
// không suy ra được loại môn / quý thì rates rỗng (khi đó chỉ còn các Rate đã chụp của khóa).
const quarterOfCourse = (row) => {
  const m = /_Q([1-4])(\d{2})(?:_|$)/.exec(String(row.course_name || ''))
  if (m) return `20${m[2]}Q${m[1]}`
  const d = String(row.start_date || '').slice(0, 10)
  return /^\d{4}-\d{2}-\d{2}$/.test(d) ? `${d.slice(0, 4)}Q${Math.floor((Number(d.slice(5, 7)) - 1) / 3) + 1}` : ''
}

export const loadCourseEditRates = async (event, row, domain) => {
  const quarter = quarterOfCourse(row)
  const { data, error } = await useSupabaseAdmin(event)
    .from('tbl_subject')
    .select('subj_code, obj_json')
    .eq('domain', domain)
  if (error) {
    console.error('[course] subject query failed:', error.message)
    throw createError({ statusCode: 500, statusMessage: 'DB_ERROR' })
  }
  const types = new Set(
    (data || [])
      .filter((s) => s.subj_code && String(row.course_name || '').startsWith(`${s.subj_code}_Q`))
      .map((s) => String(s.obj_json?.Type || '').trim())
      .filter(Boolean)
  )
  // Một loại môn duy nhất thì dùng; nhiều loại (cùng mã môn khác program) thì dùng loại của Rate đã chụp khi tạo khóa nếu có
  const snapshotType = (Array.isArray(row.obj_rate) ? row.obj_rate : []).map((r) => String(r?.subjectType || '').trim()).find(Boolean) || ''
  const subjectType = types.size === 1 ? [...types][0] : types.has(snapshotType) ? snapshotType : ''
  if (!subjectType || !quarter) return { subjectType, quarter, rates: [] }

  const rows = await rpcOrThrow(event, 'list_rates', { p_domain: domain })
  return { subjectType, quarter, rates: matchingRates(rows ?? [], subjectType, quarter) }
}
