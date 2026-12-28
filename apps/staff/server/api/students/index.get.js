// Danh sách sinh viên (phân trang) cho trang danh sách của một phòng ban. ?menuKey=&search=&page=&pageSize=&statuses=5-PROSPECT,5-OFFERED&applicationsOnly=1
// Cần quyền menu đó; dữ liệu trả về chỉ gồm các nhóm trường phòng ban được cấu hình xem (xem data/transformers/studentJson.js).
// Status: mỗi menu chỉ thấy phạm vi của mình (studentStatus.js: menuStatusScope; Admission thấy cả application, menu khác thì không).
//   filter=...  một key ở data/schemas/studentListFilters.js (đúng menu + domain đang chọn).
//   statuses=...  chỉ lấy đúng các status này (trong phạm vi nhóm của menu); applicationsOnly=1 chỉ lấy nhóm 5.
import { filterStudentJson } from '~/data/transformers/studentJson'
import { getMenuStatusScope, statusGroup, STATUS_GROUP } from '~/data/schemas/studentStatus'
import { getStudentListFilters } from '~/data/schemas/studentListFilters'

export default defineEventHandler(async (event) => {
  const q = getQuery(event)
  const { groups } = await requireStudentAccess(event, q.menuKey)

  let scope = getMenuStatusScope(q.menuKey)
  if (q.applicationsOnly === '1' || q.applicationsOnly === 'true') scope = scope.filter((g) => g === STATUS_GROUP.APPLICATION)
  const wanted = String(q.statuses ?? '').split(',').filter(Boolean)
  const statuses = [...new Set(wanted.filter((s) => scope.includes(statusGroup(s))))]
  if (!scope.length || (wanted.length && !statuses.length)) return { data: [], count: 0 }

  const domain = await selectedDomain(event)
  const filter = String(q.filter ?? '')
  if (filter && !getStudentListFilters(q.menuKey, domain).some((f) => f.key === filter && !f.disabled)) {
    throw createError({ statusCode: 400, statusMessage: 'INVALID_BODY' })
  }

  const res = await rpcOrThrow(event, 'list_students', {
    p_search: String(q.search ?? '').trim().slice(0, 100),
    p_search_name: true, // tên (objProfile.FullName) vốn luôn hiện ở danh sách / chi tiết nên cho tìm theo tên
    p_page: clampInt(q.page, 1, 100000, 1),
    p_page_size: clampInt(q.pageSize, 1, 100, 20),
    p_groups: scope,
    p_statuses: statuses.length ? statuses : null,
    p_domain: domain,
    ...(filter ? { p_filter: filter } : {}),
  })

  return {
    data: (res?.rows ?? []).map((r) => ({ id: r.id, mssv: r.mssv, status: r.status, obj_json: filterStudentJson(r.obj_json, groups) })),
    count: Number(res?.count ?? 0),
  }
})
