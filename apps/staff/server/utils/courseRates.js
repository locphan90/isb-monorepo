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
