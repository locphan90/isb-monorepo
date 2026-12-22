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
const HEADER_RIGHT_START = 0.7 // ô đầu hai cột: chữ nửa phải căn trái bắt đầu ở 70% bề rộng bảng

export const registerReportFonts = (doc, regularBase64, boldBase64) => {
  doc.addFileToVFS('NotoSans-Regular.ttf', regularBase64)
  doc.addFont('NotoSans-Regular.ttf', FONT, 'normal')
  doc.addFileToVFS('NotoSans-Bold.ttf', boldBase64)
  doc.addFont('NotoSans-Bold.ttf', FONT, 'bold')
}

const lineHeight = (sizePt) => sizePt * PT_TO_MM * LINE_GAP
const hexToRgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))

// Vẽ báo cáo lên `doc` (jsPDF đã đăng ký font). Trả về doc.
export const buildReportPdf = (doc, autoTable, model) => {
  const pageW = doc.internal.pageSize.getWidth()
  const pageH = doc.internal.pageSize.getHeight()
  const usableW = pageW - MARGIN * 2
  let y = MARGIN

  // ── 1. Ô đầu báo cáo (dòng có `right` chia hai cột: trái = nửa trang trái, phải = theo rightAlign) ──
  for (const line of model.header) {
    y += line.spaceBefore || 0
    doc.setFont(FONT, line.bold ? 'bold' : 'normal')
    doc.setFontSize(line.size)
    doc.setTextColor(0)
    const two = !!line.right
    const leftParts = line.text ? doc.splitTextToSize(line.text, two ? usableW / 2 - 2 : usableW) : []
    const leftX = !two
      ? (line.align === 'center' ? pageW / 2 : line.align === 'right' ? pageW - MARGIN : MARGIN)
      : (line.align === 'center' ? MARGIN + usableW * 0.25 : line.align === 'right' ? MARGIN + usableW / 2 - 2 : MARGIN)
    const rightX = line.rightAlign === 'center' ? MARGIN + usableW * 0.75
      : line.rightAlign === 'right' ? pageW - MARGIN
        : MARGIN + usableW * HEADER_RIGHT_START
    const rightW = line.rightAlign === 'left' ? usableW * (1 - HEADER_RIGHT_START) : usableW / 2 - 2
    const rightParts = two ? doc.splitTextToSize(line.right, rightW) : []
    const n = Math.max(leftParts.length, rightParts.length)
    for (let k = 0; k < n; k++) {
      const base = y + line.size * PT_TO_MM
      if (leftParts[k]) doc.text(leftParts[k], leftX, base, { align: two ? line.align : line.align })
      if (rightParts[k]) doc.text(rightParts[k], rightX, base, { align: line.rightAlign })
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
    headStyles: {
      font: FONT, fontStyle: 'bold', halign: 'center',
      fillColor: model.style ? hexToRgb(model.style.headFill) : [226, 232, 240],
      textColor: model.style ? hexToRgb(model.style.headText) : 20,
    },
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

export const loadReportFonts = async () => {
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
    import('jspdf'), import('jspdf-autotable'), loadReportFonts(),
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
