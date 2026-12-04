// utils/reportPdf.js
// Tạo file PDF từ "model" báo cáo (buildReportModel ở data/transformers/reportModel.js) bằng jsPDF + jspdf-autotable.
// Font Noto Sans (public/fonts) nhúng vào PDF để hiển thị đúng tiếng Việt có dấu.
//
// - buildReportPdf(doc, autoTable, model): phần VẼ, nhận thư viện từ ngoài vào nên chạy thử được bằng Node.
// - downloadReportPdf(model) / openReportPdf(model): dùng ở trình duyệt (tải thư viện + font khi cần, không làm nặng trang).
import { REPORT_SIGN_SLOTS } from '~/data/schemas/reportSchema'

const FONT = 'NotoSans'
const PT_TO_MM = 0.3528
const MARGIN = 15       // lề trang (mm)
const LINE_GAP = 1.35   // hệ số giãn dòng
const SIGN_LINE_MM = 5  // chiều cao một dòng ở khối chữ ký

export const registerReportFonts = (doc, regularBase64, boldBase64) => {
  doc.addFileToVFS('NotoSans-Regular.ttf', regularBase64)
  doc.addFont('NotoSans-Regular.ttf', FONT, 'normal')
  doc.addFileToVFS('NotoSans-Bold.ttf', boldBase64)
  doc.addFont('NotoSans-Bold.ttf', FONT, 'bold')
}

const lineHeight = (sizePt) => sizePt * PT_TO_MM * LINE_GAP

// Vẽ báo cáo lên `doc` (jsPDF đã đăng ký font). Trả về doc.
export const buildReportPdf = (doc, autoTable, model) => {
  const pageW = doc.internal.pageSize.getWidth()
  const pageH = doc.internal.pageSize.getHeight()
  const usableW = pageW - MARGIN * 2
  let y = MARGIN

  // ── 1. Ô đầu báo cáo ──
  for (const line of model.header) {
    doc.setFont(FONT, line.bold ? 'bold' : 'normal')
    doc.setFontSize(line.size)
    doc.setTextColor(0)
    const x = line.align === 'center' ? pageW / 2 : line.align === 'right' ? pageW - MARGIN : MARGIN
    for (const part of doc.splitTextToSize(line.text, usableW)) {
      doc.text(part, x, y + line.size * PT_TO_MM, { align: line.align })
      y += lineHeight(line.size)
    }
  }
  if (model.header.length) y += 3

  // ── 2. Bảng dữ liệu (độ rộng cột theo tỉ lệ weight, lặp tiêu đề cột ở mỗi trang) ──
  const totalWeight = model.columns.reduce((s, c) => s + c.weight, 0) || 1
  const columnStyles = {}
  model.columns.forEach((c, i) => {
    columnStyles[i] = { cellWidth: (usableW * c.weight) / totalWeight, halign: c.align }
  })
  // Nhiều cột mà khổ đứng thì chữ nhỏ lại để ít bị ngắt giữa từ (nên chọn khổ ngang cho báo cáo nhiều cột)
  const tableFont = model.columns.length > 6 && model.orientation === 'portrait' ? 7.5 : 9
  autoTable(doc, {
    startY: y,
    head: [model.columns.map((c) => c.label)],
    body: model.body.length
      ? model.body
      : [[{ content: '(Không có dữ liệu)', colSpan: model.columns.length, styles: { halign: 'center' } }]],
    theme: 'grid',
    margin: { left: MARGIN, right: MARGIN, top: MARGIN, bottom: MARGIN + 6 },
    styles: {
      font: FONT, fontSize: tableFont, cellPadding: tableFont < 9 ? 1.2 : 1.8, textColor: 20,
      lineColor: [120, 120, 120], lineWidth: 0.2, overflow: 'linebreak', valign: 'middle',
    },
    headStyles: { font: FONT, fontStyle: 'bold', fillColor: [226, 232, 240], textColor: 20, halign: 'center' },
    columnStyles,
    showHead: 'everyPage',
    rowPageBreak: 'avoid',
  })
  y = doc.lastAutoTable.finalY

  if (model.total) {
    y += 6
    doc.setFont(FONT, 'bold')
    doc.setFontSize(10)
    doc.setTextColor(0)
    doc.text(model.total, MARGIN, y)
  }

  // ── 3. Khối chữ ký: 3 ô trái + 3 ô phải, mỗi bên căn giữa trong nửa trang ──
  if (model.footer) {
    const f = model.footer
    const colW = usableW / 2
    const boxW = colW - 6
    doc.setFontSize(10)

    // Mỗi hàng i: số dòng cần vẽ = lớn nhất của hai bên (ô dài tự xuống dòng)
    const rows = []
    for (let i = 0; i < REPORT_SIGN_SLOTS; i++) {
      doc.setFont(FONT, f.left[i].bold ? 'bold' : 'normal')
      const l = doc.splitTextToSize(f.left[i].text, boxW)
      doc.setFont(FONT, f.right[i].bold ? 'bold' : 'normal')
      const r = doc.splitTextToSize(f.right[i].text, boxW)
      rows.push({ l, r, n: Math.max(1, l.length, r.length), lb: f.left[i].bold, rb: f.right[i].bold })
    }
    const needed = rows.reduce((s, r) => s + r.n * SIGN_LINE_MM, 0) + f.gapMm
    y += 8
    if (y + needed > pageH - MARGIN - 8) { doc.addPage(); y = MARGIN }

    const leftX = MARGIN + colW / 2
    const rightX = MARGIN + colW + colW / 2
    rows.forEach((row, i) => {
      for (let k = 0; k < row.n; k++) {
        const base = y + SIGN_LINE_MM * 0.75
        doc.setFont(FONT, row.lb ? 'bold' : 'normal')
        if (row.l[k]) doc.text(row.l[k], leftX, base, { align: 'center' })
        doc.setFont(FONT, row.rb ? 'bold' : 'normal')
        if (row.r[k]) doc.text(row.r[k], rightX, base, { align: 'center' })
        y += SIGN_LINE_MM
      }
      if (i + 1 === f.gapAfter) y += f.gapMm // chỗ trống để ký tên
    })
  }

  // ── 4. Số trang ──
  const pages = doc.getNumberOfPages()
  for (let p = 1; p <= pages; p++) {
    doc.setPage(p)
    doc.setFont(FONT, 'normal')
    doc.setFontSize(8)
    doc.setTextColor(120)
    doc.text(`Trang ${p}/${pages}`, pageW - MARGIN, pageH - 8, { align: 'right' })
  }
  return doc
}

// ── Phần chạy ở TRÌNH DUYỆT ─────────────────────────────────────────────────────────────────────
let fontCache = null

const toBase64 = (buffer) => {
  const bytes = new Uint8Array(buffer)
  let bin = ''
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000))
  return btoa(bin)
}

const loadFonts = async () => {
  if (fontCache) return fontCache
  const get = async (path) => {
    const res = await fetch(path)
    if (!res.ok) throw new Error(`FONT_LOAD_FAILED ${path}`)
    return toBase64(await res.arrayBuffer())
  }
  fontCache = { regular: await get('/fonts/NotoSans-Regular.ttf'), bold: await get('/fonts/NotoSans-Bold.ttf') }
  return fontCache
}

// Tạo đối tượng jsPDF từ model (tải jsPDF + font ở lần đầu)
export const createReportPdf = async (model) => {
  const [{ jsPDF }, { default: autoTable }, fonts] = await Promise.all([
    import('jspdf'), import('jspdf-autotable'), loadFonts(),
  ])
  const doc = new jsPDF({ orientation: model.orientation, unit: 'mm', format: 'a4' })
  registerReportFonts(doc, fonts.regular, fonts.bold)
  return buildReportPdf(doc, autoTable, model)
}

export const downloadReportPdf = async (model) => {
  const doc = await createReportPdf(model)
  doc.save(model.fileName)
}

// Mở PDF ở tab mới (để xem/in). Trình duyệt chặn popup thì trả false.
export const openReportPdf = async (model) => {
  const doc = await createReportPdf(model)
  const url = URL.createObjectURL(doc.output('blob'))
  const win = window.open(url, '_blank')
  if (!win) { URL.revokeObjectURL(url); return false }
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
  return true
}
