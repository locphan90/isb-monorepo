// Hàm THUẦN cho báo cáo dùng chung (không Vue/Nuxt/Supabase): chuẩn hóa ô đầu/cuối báo cáo, định dạng giá trị,
// dựng "model" mà cả màn hình xem (HTML) lẫn file PDF cùng dùng để hai bên luôn giống nhau.
import {
  REPORT_HEADER_SLOTS, REPORT_SIGN_SLOTS, REPORT_ALIGNS, REPORT_ORIENTATIONS,
  REPORT_TEXT_MAX, REPORT_SIGN_GAP_MM, REPORT_COLUMN_TYPES,
} from '../schemas/reportSchema.js'

const clampText = (v) => String(v ?? '').replace(/\r?\n/g, ' ').slice(0, REPORT_TEXT_MAX)
const clampNum = (v, min, max, fallback) => {
  const n = Number(v)
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback
}

// ── Token trong văn bản mặc định: {today}, {today_vn}, {course_name}... ─────────────────────────
// Token không có giá trị thì giữ nguyên (không biến mất âm thầm)
export const renderTokens = (text, vars = {}) =>
  String(text ?? '').replace(/\{([a-z_][a-z0-9_]*)\}/gi, (m, k) => (vars[k] != null ? String(vars[k]) : m))

// '2026-02-01' -> 'ngày 1 tháng 2 năm 2026'
export const vnDateText = (iso) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || ''))
  return m ? `ngày ${Number(m[3])} tháng ${Number(m[2])} năm ${m[1]}` : ''
}
// '2026-12-10' -> '10 December 2026'
const EN_MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
export const enDateText = (iso) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || ''))
  return m ? `${Number(m[3])} ${EN_MONTHS[Number(m[2]) - 1]} ${m[1]}` : ''
}
// '2026-02-01' -> '01/02/2026'
export const dmyDate = (iso) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || ''))
  return m ? `${m[3]}/${m[2]}/${m[1]}` : String(iso ?? '')
}

// ── Ô đầu báo cáo: đúng REPORT_HEADER_SLOTS dòng { text, align, bold, size, right, rightAlign, spaceBefore } ──
// right (tùy chọn): chữ ở nửa phải của cùng dòng (dòng hai cột, vd tên trường | quốc hiệu); khi có right thì text nằm nửa trái.
// rightAlign: 'center' = giữa nửa phải, 'left' = bắt đầu ở khoảng 70% bề rộng, 'right' = sát lề phải. spaceBefore: khoảng cách phía trên dòng (mm).
export const emptyHeaderLine = () => ({ text: '', align: 'left', bold: false, size: 10, right: '', rightAlign: 'left', spaceBefore: 0 })

export const normalizeHeader = (lines) => {
  const src = Array.isArray(lines) ? lines : []
  return Array.from({ length: REPORT_HEADER_SLOTS }, (_, i) => {
    const l = src[i] || {}
    return {
      text: clampText(l.text),
      align: REPORT_ALIGNS.includes(l.align) ? l.align : 'left',
      bold: l.bold === true,
      size: clampNum(l.size, 7, 20, 10),
      right: clampText(l.right),
      rightAlign: REPORT_ALIGNS.includes(l.rightAlign) ? l.rightAlign : 'left',
      spaceBefore: clampNum(l.spaceBefore, 0, 30, 0),
    }
  })
}

// ── Kiểu bảng (tùy chọn): màu nền / màu chữ của hàng tiêu đề cột, dạng '#rrggbb'. null = kiểu mặc định ──────────
const HEX = /^#[0-9a-f]{6}$/i
export const normalizeStyle = (s) => (s
  ? { headFill: HEX.test(String(s.headFill)) ? s.headFill : '#e2e8f0', headText: HEX.test(String(s.headText)) ? s.headText : '#141414' }
  : null)

// ── Ô chữ ký cuối báo cáo: { left: [3], right: [3], gapMm, gapAfter } ───────────────────────────
// gapAfter: chỗ trống để ký nằm SAU dòng thứ mấy (1..3, mặc định 3 = sau dòng cuối, ví dụ sau chức danh "Giám đốc")
export const emptySignCell = () => ({ text: '', bold: false })

export const normalizeFooter = (footer) => {
  const side = (cells) => {
    const src = Array.isArray(cells) ? cells : []
    return Array.from({ length: REPORT_SIGN_SLOTS }, (_, i) => ({
      text: clampText(src[i]?.text),
      bold: src[i]?.bold === true,
    }))
  }
  return {
    left: side(footer?.left),
    right: side(footer?.right),
    gapMm: clampNum(footer?.gapMm, 0, 60, REPORT_SIGN_GAP_MM),
    gapAfter: Math.round(clampNum(footer?.gapAfter, 1, REPORT_SIGN_SLOTS, REPORT_SIGN_SLOTS)),
  }
}

// ── Cột và giá trị ──────────────────────────────────────────────────────────────────────────────
const humanize = (key) => String(key).replace(/[_-]+/g, ' ').replace(/^\w/, (c) => c.toUpperCase())

// Báo cáo không khai báo cột (vd "select A, B, C from D"): lấy tên cột theo thứ tự trong kết quả
export const deriveColumns = (rows) => {
  const keys = []
  for (const r of (rows || []).slice(0, 20)) {
    for (const k of Object.keys(r || {})) if (!keys.includes(k)) keys.push(k)
  }
  return keys.map((key) => ({ key, label: humanize(key), type: 'text', align: 'left', weight: 1 }))
}

export const normalizeColumn = (c) => ({
  key: String(c.key),
  label: String(c.label ?? humanize(c.key)),
  type: REPORT_COLUMN_TYPES.includes(c.type) ? c.type : 'text',
  align: REPORT_ALIGNS.includes(c.align) ? c.align : (['int', 'number', 'money'].includes(c.type) ? 'right' : 'left'),
  weight: clampNum(c.weight, 0.2, 20, 1), // tỉ lệ độ rộng tương đối giữa các cột
})

const NUM_FMT = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 2 })
const MONEY_FMT = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 0 })

export const formatCell = (value, type = 'text') => {
  if (value == null || value === '') return ''
  switch (type) {
    case 'int': { const n = Number(value); return Number.isFinite(n) ? String(Math.trunc(n)) : String(value) }
    case 'number': { const n = Number(value); return Number.isFinite(n) ? NUM_FMT.format(n) : String(value) }
    case 'money': { const n = Number(value); return Number.isFinite(n) ? MONEY_FMT.format(n) : String(value) }
    case 'date': return dmyDate(value)
    case 'bool': return value === true || value === 'true' || value === 1 ? 'x' : ''
    default: return typeof value === 'object' ? JSON.stringify(value) : String(value).trim()
  }
}

// Tên file an toàn: bỏ dấu tiếng Việt, ký tự lạ -> '_'
export const safeFileName = (name, fallback = 'report') => {
  const base = String(name || '')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D')
    .replace(/\.pdf$/i, '')
    .replace(/[^A-Za-z0-9._-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 100)
  return `${base || fallback}.pdf`
}

// ── Model dùng chung cho màn hình xem và PDF ───────────────────────────────────────────────────
// input: { columns?, rows, showIndex?, indexLabel?, header, footer, orientation, fileName, totalLabel?, style?, truncated? }
export const buildReportModel = (input) => {
  const rows = Array.isArray(input.rows) ? input.rows : []
  const cols = (input.columns?.length ? input.columns : deriveColumns(rows)).map(normalizeColumn)
  const showIndex = input.showIndex !== false
  const indexLabel = input.indexLabel || 'STT'

  const columns = [
    ...(showIndex ? [{ label: indexLabel, align: 'center', weight: 0.7 }] : []),
    ...cols.map((c) => ({ label: c.label, align: c.align, weight: c.weight })),
  ]
  const body = rows.map((r, i) => [
    ...(showIndex ? [String(i + 1)] : []),
    ...cols.map((c) => formatCell(r?.[c.key], c.type)),
  ])

  const header = normalizeHeader(input.header).filter((l) => l.text.trim() !== '' || l.right.trim() !== '')
  const footerFull = normalizeFooter(input.footer)
  const hasFooter = [...footerFull.left, ...footerFull.right].some((c) => c.text.trim() !== '')

  return {
    orientation: REPORT_ORIENTATIONS.includes(input.orientation) ? input.orientation : 'portrait',
    header,
    columns,
    body,
    total: input.totalLabel ? `${input.totalLabel}: ${rows.length}` : '',
    footer: hasFooter ? footerFull : null,
    style: normalizeStyle(input.style),
    fileName: safeFileName(input.fileName),
    truncated: input.truncated === true,
  }
}
