// Danh sách sinh viên (phân trang) cho trang danh sách của một phòng ban. ?menuKey=&search=&page=&pageSize=&statuses=20,21&applicationsOnly=1
// Cần quyền menu đó; dữ liệu trả về chỉ gồm các nhóm trường phòng ban được cấu hình xem (xem data/transformers/studentJson.js).
// Status: mỗi menu chỉ thấy phạm vi của mình (studentStatus.js: menuStatusScope; Admission thấy cả application, menu khác thì không).
//   statuses=20,21  chỉ lấy các status này (giao với phạm vi của menu); applicationsOnly=1 chỉ lấy status 20-29.
import { filterStudentJson } from '~/data/transformers/studentJson'
import { getMenuStatusScope, statusSpan, STUDENT_STATUS_RANGES } from '~/data/schemas/studentStatus'

export default defineEventHandler(async (event) => {
  const q = getQuery(event)
  const { groups } = await requireStudentAccess(event, q.menuKey)

  const scope = new Set(statusSpan(getMenuStatusScope(q.menuKey)))
  let wanted = String(q.statuses ?? '').split(',').map((s) => Number.parseInt(s, 10)).filter(Number.isInteger)
  if (!wanted.length) wanted = [...scope]
  if (q.applicationsOnly === '1' || q.applicationsOnly === 'true') {
    const apps = new Set(statusSpan(STUDENT_STATUS_RANGES.application))
    wanted = wanted.filter((s) => apps.has(s))
  }
  const statuses = [...new Set(wanted.filter((s) => scope.has(s)))]
  if (!statuses.length) return { data: [], count: 0 }

  const res = await rpcOrThrow(event, 'list_students', {
    p_search: String(q.search ?? '').trim().slice(0, 100),
    p_search_name: true, // tên (objProfile.FullName) vốn luôn hiện ở danh sách / chi tiết nên cho tìm theo tên
    p_page: clampInt(q.page, 1, 100000, 1),
    p_page_size: clampInt(q.pageSize, 1, 100, 20),
    p_statuses: statuses,
    p_domain: await selectedDomain(event),
  })

  return {
    data: (res?.rows ?? []).map((r) => ({ id: r.id, mssv: r.mssv, i_status: r.i_status, obj_json: filterStudentJson(r.obj_json, groups) })),
    count: Number(res?.count ?? 0),
  }
})
