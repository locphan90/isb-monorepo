// Danh sách bản ghi PREMBA (status 30-39) cho Pre-Offer Manager (phân trang). ?search=&page=&pageSize=&statuses=30,31
// Cần quyền menu admission-pre-offer. Chỉ trả các cột hiển thị của danh sách (không trả cả obj_json).
import { STUDENT_STATUS_RANGES, statusSpan } from '~/data/schemas/studentStatus'
import { preOfferRow } from '~/data/transformers/preOffer'

export default defineEventHandler(async (event) => {
  await requirePreOfferAccess(event)
  const q = getQuery(event)

  const scope = new Set(statusSpan(STUDENT_STATUS_RANGES.premba))
  const wanted = String(q.statuses ?? '').split(',').map((s) => Number.parseInt(s, 10)).filter(Number.isInteger)
  const statuses = wanted.length ? [...new Set(wanted.filter((s) => scope.has(s)))] : [...scope]
  if (!statuses.length) return { data: [], count: 0 }

  const res = await rpcOrThrow(event, 'list_students', {
    p_search: String(q.search ?? '').trim().slice(0, 100),
    p_search_name: true,
    p_page: clampInt(q.page, 1, 100000, 1),
    p_page_size: clampInt(q.pageSize, 1, 100, 20),
    p_statuses: statuses,
    p_domain: await selectedDomain(event),
  })
  return { data: (res?.rows ?? []).map(preOfferRow), count: Number(res?.count ?? 0) }
})
