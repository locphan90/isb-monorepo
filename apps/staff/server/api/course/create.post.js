// Tạo khóa học. body: { domain, subjCode, prg, program, className, quarter, coef, pic, rateIds, lecturers }
// - Quyền: menu Create Course. Domain do server xác nhận theo user (không tin domain client gửi).
// - Tên khóa dựng theo quy tắc của domain (courseRules.js); số thứ tự và kiểm tra trùng do hàm SQL create_course làm trong một giao dịch.
// - Tên lớp theo quy tắc của domain (courseRules.js): domain đặt tên theo program = ký tự đầu của program + số thứ tự (DB cấp); domain nhập tay (vd WSU) dùng className.
// - prg = cột prg của môn (tìm môn trong tbl_subject); program = program dùng đặt tên. Rate do DB tra theo loại môn của môn học và quý (client không gửi Rate).
// - start_date / end_date = ngày đầu / ngày cuối của quý (form không còn nhập ngày).
// - PIC (không bắt buộc): phải nằm trong danh sách PIC của domain (tbl_misc cat = 'PIC'); lưu vào cột tbl_course.pic sau khi tạo khóa
//   (create_course không đổi). Nếu bước lưu PIC lỗi thì khóa vẫn được tạo, kết quả trả picSaved = false để client cảnh báo.
// - Giảng viên: email phải thuộc giảng viên đang hoạt động trong tbl_lecturer; tên lưu vào khóa lấy từ DB, không lấy từ client.
//   Mỗi giảng viên có ngày dạy (mặc định ngày đầu / cuối của quý) và các chi phí khác (Per Diem, Air Ticket, Other).
// - Rate: client gửi rateIds (có thể nhiều); server tra lại các Rate hợp lệ theo loại môn của môn học + quý và chụp số tiền vào
//   tbl_course.obj_rate; cột rate = Rate chọn đầu tiên (null nếu không chọn). Id không hợp lệ bị từ chối.
// - Sau khi create_course, MỘT lệnh update ghi pic, rate, obj_rate và danh sách giảng viên đầy đủ (không phụ thuộc hàm create_course
//   có giữ các trường mới hay không). Nếu bước này lỗi thì khóa vẫn được tạo, kết quả trả detailsSaved = false để client cảnh báo.
import { randomUUID } from 'node:crypto'
import { COURSE_MENU_KEY } from '~/data/schemas/courseSchema'
import { validateCoursePayload, courseNamePlan, quarterRange } from '~/data/transformers/courseRules'

export default defineEventHandler(async (event) => {
  const { email } = await requireAdminAccess(event, COURSE_MENU_KEY)
  const body = (await readBody(event)) || {}
  const domain = await resolveSubjectDomain(event, email, body.domain)

  const input = { ...body, domain }
  const err = validateCoursePayload(input)
  if (err) throwInvalid(err)

  // PIC chọn từ danh sách của domain: kiểm tra lại ở server, không tin client
  const pic = String(body.pic ?? '').trim().toLowerCase()
  if (pic && !(await loadPicEmails(event, domain)).includes(pic)) throwInvalid('The selected PIC is not valid for this domain.')

  const plan = courseNamePlan(input)
  const quarter = String(body.quarter).trim()
  const { start, end } = quarterRange(quarter)

  // Rate chọn cho khóa: tra lại ở server theo loại môn + quý, không tin số tiền từ client
  const rateIds = body.rateIds ?? []
  const available = rateIds.length
    ? (await loadCourseRates(event, { domain, prg: String(body.prg).trim(), subjCode: String(body.subjCode).trim(), quarter })).rates
    : []
  const chosen = rateIds.map((id) => {
    const rate = available.find((r) => r.id === Number(id))
    if (!rate) throwInvalid('One of the selected rates is not valid for this subject and quarter.')
    return rate
  })

  // Giảng viên chọn từ danh sách tbl_lecturer: kiểm tra lại ở server và dùng tên chuẩn trong DB; ngày dạy trống = cả quý
  const lecturers = await normalizeCourseLecturers(event, body.lecturers, new Map(), { start, end }, domain)

  const course = await rpcOrThrow(event, 'create_course', {
    p_domain: domain,
    p_prg: String(body.prg).trim(),
    p_subj_code: String(body.subjCode).trim(),
    p_quarter: quarter,
    p_name: plan.name,
    p_numbered: plan.numbered,
    p_coef: Number(body.coef),
    p_start: start,
    p_end: end,
    // create_course nhận đúng dạng giảng viên cũ; phần mới (ngày dạy, chi phí khác) được ghi ở lệnh update bên dưới
    p_lecturers: lecturers.map(({ email: e, name, role, cost_up, cost_qty, noofsection }) => ({ email: e, name, role, cost_up, cost_qty, noofsection })),
    p_user: email,
  })

  // Ghi phần hàm create_course không nhận: PIC, các Rate đã chọn, giảng viên đầy đủ. Lỗi ở bước này không làm mất khóa đã tạo
  const rate = chosen[0]?.rate ?? null
  const patch = { rate, obj_rate: chosen, obj_lecturer: lecturers.map((l) => ({ ...l, id: randomUUID(), created_by: email })), ...(pic ? { pic } : {}) }
  const { error: detailsError } = course?.id
    ? await useSupabaseAdmin(event).from('tbl_course').update(patch).eq('id', course.id)
    : { error: { message: 'create_course did not return the course id' } }
  const detailsSaved = !detailsError
  if (detailsError) console.error('[course] save course details failed:', detailsError.message)
  return {
    course: {
      ...course,
      rate: detailsSaved ? rate : (course?.rate ?? null),
      rates: detailsSaved ? chosen : [],
      pic: detailsSaved && pic ? pic : null,
      picSaved: detailsSaved || !pic,
      detailsSaved,
    },
  }
})
