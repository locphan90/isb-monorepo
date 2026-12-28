// Danh sách giảng viên + chi phí của một khóa cho hộp thoại Add Cost. ?id=&domain=
import { COURSE_MENU_KEY, COURSE_BUTTONS } from '~/data/schemas/courseSchema'
import { canEditEntry, canEditHours } from '~/data/transformers/courseCosts'

export default defineEventHandler(async (event) => {
  const actor = await requireAdminAccess(event, COURSE_MENU_KEY, COURSE_BUTTONS.ADD_COST)
  const q = getQuery(event)
  const domain = await resolveSubjectDomain(event, actor.email, q.domain)
  const row = await loadCourseRow(event, parseCourseId(q.id), domain)
  const lecturers = courseLecturersOf(row).map((l, i) => ({
    ...l,
    canEdit: canEditHours(l, i, actor),
    other_costs: l.other_costs.map((c) => ({ ...c, canEdit: canEditEntry(c, actor) })),
  }))
  return { lecturers, rates: (await loadCourseEditRates(event, row, domain)).rates }
})
