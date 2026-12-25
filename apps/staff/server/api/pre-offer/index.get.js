// Danh sách bản ghi PREMBA (nhóm 6-) cho Pre-Offer Manager (phân trang). ?search=&page=&pageSize=&statuses=6-PROSPECT,6-ACCEPTED
// Cần quyền menu admission-pre-offer. Chỉ trả các cột hiển thị của danh sách (không trả cả obj_json).
import { STATUS_GROUP, isPrembaStatus } from '~/data/schemas/studentStatus'
import { preOfferRow } from '~/data/transformers/preOffer'

export default defineEventHandler(async (event) => {
  await requirePreOfferAccess(event)
  const q = getQuery(event)

  const wanted = String(q.statuses ?? '').split(',').filter(Boolean)
  const statuses = [...new Set(wanted.filter(isPrembaStatus))]
  if (wanted.length && !statuses.length) return { data: [], count: 0 }

  const res = await rpcOrThrow(event, 'list_students', {
    p_search: String(q.search ?? '').trim().slice(0, 100),
    p_search_name: true,
    p_page: clampInt(q.page, 1, 100000, 1),
    p_page_size: clampInt(q.pageSize, 1, 100, 20),
    p_groups: [STATUS_GROUP.PREMBA],
    p_statuses: statuses.length ? statuses : null,
    p_domain: await selectedDomain(event),
  })
  return { data: (res?.rows ?? []).map(preOfferRow), count: Number(res?.count ?? 0) }
})
