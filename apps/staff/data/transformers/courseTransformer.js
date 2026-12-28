// Hàm thuần cho form Create Course: không đụng Vue / Supabase
// Quy tắc đặt tên, quý và kiểm tra dữ liệu nằm ở courseRules.js (dùng chung với server)
import { emptyCourseLecturer, normalizeIndividualPayment } from '../schemas/courseSchema.js'
import { validateCoursePayload, validateCourseUpdate, isValidProgram, resolveProgram } from './courseRules.js'
import { formatAmount } from './subjectTransformer.js'

// Dòng tbl_subject -> item cho ô chọn môn học.
// value = mã môn (Course Schedule dùng để khớp khóa theo '<mã môn>_Q'); key = '<prg>|<mã môn>' vì cùng mã có thể ở nhiều dòng
// prg = giá trị cột prg của môn; programOk = prg có phải program hợp lệ của domain không (môn cũ lưu tên domain thì không):
// chỉ khi hợp lệ mới hiện trong tên và dùng làm program của lớp
export const toSubjectOptions = (rows = [], domain = '') =>
  rows.map(r => {
    const programOk = isValidProgram(domain, r.prg)
    return {
      key: `${r.prg || ''}|${r.subj_code}`,
      value: r.subj_code,
      prg: r.prg || '',
      programOk,
      title: `${r.subj_code} - ${r.obj_json?.SubjName || ''}${programOk ? ` (${r.prg})` : ''}`,
      subjName: r.obj_json?.SubjName || '',
      type: r.obj_json?.Type || ''
    }
  })

const num = (v) => Number(v) || 0

const toOtherCostJson = (c) => ({
  type: c.type,
  unit: c.unit,
  unit_price: num(c.unit_price),
  qty: num(c.qty)
})

const toCourseLecturerJson = (l) => ({
  email: l.lecturer.email,
  name: l.lecturer.name,
  role: l.role,
  cost_up: num(l.cost_up),
  cost_qty: num(l.cost_qty),
  noofsection: num(l.noofsection),
  individual_payment: normalizeIndividualPayment(l.individual_payment),
  start_date: String(l.start_date || '').trim(),
  end_date: String(l.end_date || '').trim(),
  other_costs: (l.other_costs || []).map(toOtherCostJson)
})

// Rate của khóa để hiện ở danh sách / hộp thoại: cột rate của khóa (đi theo Rate của giảng viên đầu tiên, đổi khi sửa khóa);
// khóa chưa có cột rate thì nối các Rate đã chụp lúc tạo khóa bằng ' / '; '' nếu chưa có gì
export const courseRatesText = (c) => {
  if (c?.rate != null) return formatAmount(c.rate)
  return c?.rates?.length ? c.rates.map((r) => formatAmount(r.rate)).join(' / ') : ''
}

// Rate mặc định của giảng viên mới thêm vào khóa đã có: cột rate của khóa, không có thì Rate đã chụp đầu tiên
export const courseDefaultRate = (c) => c?.rate ?? c?.rates?.[0]?.rate ?? 0

// Các mức Rate / giờ để chọn cho giảng viên của khóa (hộp thoại Edit): [{ rate, note }], bỏ trùng số tiền (giữ cái đứng trước).
// validRates = các Rate hợp lệ của loại môn + quý của khóa (API /api/course/edit-rates, cùng danh sách với form tạo khóa);
// sau đó là các Rate đã chụp lúc tạo khóa (nếu không còn trong danh sách trên), cuối cùng là cột rate cũ. note = giai đoạn hiệu lực
export const courseRateChoices = (c, validRates = []) => {
  const out = []
  const add = (r) => {
    const v = Number(r?.rate)
    if (!Number.isFinite(v) || out.some((x) => x.rate === v)) return
    out.push({ rate: v, note: r?.validFrom ? `${r.validFrom} → ${r.validThru || 'no end'}` : '' })
  }
  for (const r of validRates || []) add(r)
  for (const r of c?.rates || []) add(r)
  if (!out.length && c?.rate != null) add({ rate: c.rate })
  return out
}

// Khóa trong danh sách (API /api/course/list) -> dữ liệu form sửa. Luôn có ít nhất một dòng giảng viên để nhập.
// Giảng viên cũ chưa có ngày dạy thì lấy ngày đầu / cuối của khóa
export const courseToEditForm = (c) => {
  const defaults = { cost_up: courseDefaultRate(c), start_date: c.startDate || '', end_date: c.endDate || '' }
  return {
    coef: c.coef ?? 1,
    pic: c.pic || '',
    lecturers: (c.lecturers || []).length
      ? c.lecturers.map(l => ({
          lecturer: { email: l.email, name: l.name || l.email },
          role: l.role || 'Lecturer',
          cost_up: num(l.cost_up),
          cost_qty: num(l.cost_qty),
          noofsection: num(l.noofsection),
          individual_payment: normalizeIndividualPayment(l.individual_payment),
          start_date: l.start_date || defaults.start_date,
          end_date: l.end_date || defaults.end_date,
          other_costs: (l.other_costs || []).map(o => ({ ...o }))
        }))
      : [emptyCourseLecturer(defaults)]
  }
}

// Form sửa -> dữ liệu gửi lên /api/course/update (bỏ các dòng chưa chọn giảng viên). Domain do server xác nhận lại.
export const toUpdateCoursePayload = (id, f, domain) => ({
  id,
  domain,
  coef: Number(f.coef),
  pic: String(f.pic || '').trim(),
  // chỉ gửi người làm giảng viên đầu tiên (giờ giảng, giá giờ nhập ở Add Cost)
  lecturer: f.lecturers[0]?.lecturer?.email ? { email: f.lecturers[0].lecturer.email } : null
})

export const validateCourseEditForm = (payload) => validateCourseUpdate({ ...payload, lecturers: [] })

// Dòng giảng viên của hộp thoại Add Cost -> dữ liệu gửi đi (null nếu chưa chọn người)
export const toLecturerEntry = (row) => (row?.lecturer?.email ? toCourseLecturerJson(row) : null)

// Form + môn đã chọn -> dữ liệu gửi lên API (bỏ các dòng chưa chọn giảng viên). Domain do server xác nhận lại.
// rateIds: id các Rate đã chọn (server tra lại số tiền, client không gửi)
// prg = cột prg của môn (để server tìm đúng môn); program = program dùng đặt tên lớp (prg của môn nếu hợp lệ, không thì program đã chọn)
export const toCreateCoursePayload = (f, subject, domain) => ({
  domain,
  subjCode: subject?.value || '',
  prg: subject?.prg || '',
  program: resolveProgram(domain, subject?.prg, f.program),
  className: f.class_name,
  quarter: f.quarter,
  coef: Number(f.coef),
  pic: String(f.pic || '').trim(),
  rateIds: (f.rate_ids || []).map(Number),
  lecturers: f.lecturers.filter(l => l.lecturer?.email).map(toCourseLecturerJson)
})

// Kiểm tra payload ở trình duyệt (server kiểm tra lại bằng cùng hàm), trả về chuỗi lỗi (rỗng nếu hợp lệ)
export const validateCourseForm = (payload) => validateCoursePayload(payload)

const ERROR_MESSAGES = {
  COURSE_DUPLICATED: 'A course with this name already exists.',
  COURSE_NOT_FOUND: 'This course no longer exists. Please reload the list.',
  COURSE_NAME_EXHAUSTED: 'Too many classes already use this name. Please contact the administrator.',
  SUBJECT_NOT_FOUND: 'This subject is no longer available. Please reload the page.',
  DOMAIN_NOT_ALLOWED: 'You do not have access to this domain.',
  FORBIDDEN: 'You do not have permission to do this.',
  INVALID_BODY: 'Invalid data.',
  INVALID_VALUE: 'Invalid data.',
  COURSE_HAS_STUDENTS: 'This course already has students, so it cannot be deleted.',
  COURSE_CHANGED: 'Someone else has just changed this course. Please reload and try again.',
  NOT_OWNER: 'You can only change entries that you added.'
}

export const courseErrorMessage = (e) => {
  const text = [e?.data?.statusMessage, e?.statusMessage, e?.message].filter(Boolean).join(' | ')
  const code = Object.keys(ERROR_MESSAGES).find((c) => text.includes(c))
  if (code) return ERROR_MESSAGES[code]
  if (e?.data?.statusMessage?.startsWith('INVALID:')) return e.data.statusMessage.slice(8).trim()
  return 'Something went wrong. Please try again.'
}
