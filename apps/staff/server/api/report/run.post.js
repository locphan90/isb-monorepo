// Chạy một báo cáo dùng chung. body: { report: 'course-students', params: { course_id: 12 } }
// -> { report, defaults: { header, footer, fileName }, rows, truncated }
// Quyền: menu (+ nút nếu báo cáo khai buttonKey) của chính báo cáo; báo cáo dùng chung cho nhiều menu (vd student-grades)
// tự kiểm quyền bằng `authorize(event, params)`. SQL luôn do server định nghĩa (server/utils/reports).
import { getReportDef } from '../../utils/reports'
import {
  renderTokens, vnDateText, enDateText, dmyDate, normalizeHeader, normalizeFooter,
} from '~/data/transformers/reportModel'

export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  const def = getReportDef(body?.report)
  if (!def) throw createError({ statusCode: 404, statusMessage: 'REPORT_NOT_FOUND' })

  // Báo cáo thường: kiểm quyền trước khi đọc tham số. Báo cáo có `authorize`: quyền phụ thuộc tham số (vd menu đang bấm) nên đọc tham số trước.
  let access = def.authorize ? null : await requireAdminAccess(event, def.menuKey, def.buttonKey || null)
  const params = parseReportParams(def.params, body?.params)
  if (def.authorize) access = await def.authorize(event, params)
  const domains = await accessDomains(event, access)
  const prepared = def.prepare ? await def.prepare({ event, email: access.email, domains, access }, params) : {}
  const { rows, truncated } = await runReportQuery(event, def, params)

  // Văn bản mặc định: thay {today}, {today_vn}, {today_en} và các biến của báo cáo (vd {course_name})
  const today = todayVN()
  const vars = { today: dmyDate(today), today_vn: vnDateText(today), today_en: enDateText(today), ...(prepared?.vars || {}) }
  const t = (text) => renderTokens(text, vars)
  const layout = def.layout || {}
  const side = (cells) => (cells || []).map((c) => ({ ...c, text: t(c.text) }))

  return {
    report: {
      key: def.key,
      title: def.title,
      columns: def.columns || null, // null: client lấy tên cột từ kết quả
      showIndex: def.showIndex !== false,
      indexLabel: def.indexLabel || 'STT',
      totalLabel: def.totalLabel || '',
      orientation: def.orientation || 'portrait',
      style: def.style || null, // màu hàng tiêu đề cột { headFill, headText } (tùy chọn)
    },
    defaults: {
      header: normalizeHeader((layout.header || []).map((l) => ({ ...l, text: t(l.text), right: t(l.right) }))),
      footer: normalizeFooter({ ...layout.footer, left: side(layout.footer?.left), right: side(layout.footer?.right) }),
      fileName: t(layout.fileName || def.key),
    },
    rows: def.sort ? def.sort(rows) : rows,
    truncated,
  }
})
