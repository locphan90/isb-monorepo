// Sửa khóa học. body: { id, domain, coef, pic, lecturer: { email } | null }
// Chỉ sửa hệ số, PIC và NGƯỜI làm giảng viên đầu tiên. Giờ giảng, giá giờ, giảng viên khác, chi phí nhập ở Add Cost (costs.post.js).
// Quyền: menu Create Course + nút `edit`.
import { randomUUID } from 'node:crypto'
import { COURSE_MENU_KEY, COURSE_BUTTONS } from '~/data/schemas/courseSchema'
import { validateCourseUpdate } from '~/data/transformers/courseRules'
import { replaceFirstLecturer } from '~/data/transformers/courseCosts'

export default defineEventHandler(async (event) => {
  const { email } = await requireAdminAccess(event, COURSE_MENU_KEY, COURSE_BUTTONS.EDIT)
  const body = (await readBody(event)) || {}
  const id = parseCourseId(body.id)
  const domain = await resolveSubjectDomain(event, email, body.domain)

  const err = validateCourseUpdate({ coef: body.coef, pic: body.pic, lecturers: [] })
  if (err) throwInvalid(err)

  const current = await loadCourseRow(event, id, domain)
  const pic = String(body.pic ?? '').trim().toLowerCase()
  if (pic && pic !== String(current.pic || '').trim().toLowerCase() && !(await loadPicEmails(event, domain)).includes(pic)) {
    throwInvalid('The selected PIC is not valid for this domain.')
  }

  const lecturers = courseLecturersOf(current)
  const chosen = String(body.lecturer?.email ?? '').trim().toLowerCase()
  let next = null
  // đổi người: dòng mới lấy giá trị mặc định (Rate của khóa, ngày của khóa, chưa có giờ)
  if (chosen && chosen !== lecturers[0]?.email) {
    ;[next] = await normalizeCourseLecturers(event, [{
      email: chosen, role: 'Lecturer', cost_up: current.rate ?? courseRatesOf(current)[0]?.rate ?? 0,
      cost_qty: 0, noofsection: 0, individual_payment: 'No',
    }], new Map(), { start: toDateOnly(current.start_date), end: toDateOnly(current.end_date) }, domain)
  }
  const merged = replaceFirstLecturer(lecturers, next, email, randomUUID)
  if (merged.error) throwInvalid(merged.error)

  const rate = next ? next.cost_up : null
  const saved = await saveCourseRow(event, current, {
    coef: Number(body.coef), pic: pic || null, obj_lecturer: merged.lecturers, ...(rate > 0 ? { rate } : {}),
  })
  return { course: toCourseRow(saved, todayVN()) }
})
