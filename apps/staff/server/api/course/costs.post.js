// Thêm / sửa / xóa giảng viên thêm và chi phí của khóa.
// body: { id, domain, action: add_lecturer | update_lecturer | add_cost | update_cost | delete, itemId?, lecturerId?, data? }
// Quyền: menu Create Course + nút add_cost. Sửa / xóa: chỉ người đã nhập, trừ SYS / SYSADMIN.
import { randomUUID } from 'node:crypto'
import { COURSE_MENU_KEY, COURSE_BUTTONS } from '~/data/schemas/courseSchema'
import { distinctRateAmounts, checkLecturerRates, validateCourseUpdate, nextCourseRate } from '~/data/transformers/courseRules'
import { applyCostAction } from '~/data/transformers/courseCosts'

export default defineEventHandler(async (event) => {
  const actor = await requireAdminAccess(event, COURSE_MENU_KEY, COURSE_BUTTONS.ADD_COST)
  const body = (await readBody(event)) || {}
  const domain = await resolveSubjectDomain(event, actor.email, body.domain)
  const current = await loadCourseRow(event, parseCourseId(body.id), domain)
  const lecturers = courseLecturersOf(current)
  let data = body.data || {}

  if (body.action === 'add_lecturer' || body.action === 'update_lecturer') {
    const err = validateCourseUpdate({ coef: 1, pic: '', lecturers: [data] })
    if (err) throwInvalid(err)
    const old = lecturers.find((l) => l.id === body.itemId)
    const validRates = (await loadCourseEditRates(event, current, domain)).rates
    const rateErr = checkLecturerRates(
      [data],
      distinctRateAmounts([...courseRatesOf(current), ...validRates], current.rate),
      new Map(old ? [[old.email, old.cost_up]] : [])
    )
    if (rateErr) throwInvalid(rateErr)
    ;[data] = await normalizeCourseLecturers(event, [data], new Map(old ? [[old.email, old.name]] : []), {
      start: toDateOnly(current.start_date), end: toDateOnly(current.end_date),
    }, domain)
  }

  const res = applyCostAction(lecturers, { ...body, data }, actor, randomUUID)
  if (res.code === 'NOT_OWNER') throw createError({ statusCode: 403, statusMessage: 'NOT_OWNER' })
  if (res.error) throwInvalid(res.error)
  // cột rate của khóa đi theo giá giờ của giảng viên đầu tiên
  const rate = nextCourseRate(lecturers, res.lecturers, current.rate)
  await saveCourseRow(event, current, { obj_lecturer: res.lecturers, ...(rate !== null ? { rate } : {}) })
  return { ok: true }
})
