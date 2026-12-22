// Vẽ PDF cho các mẫu in Student Advisor (A4 đứng), cùng thư viện và font với bảng điểm ở Create Course (utils/reportPdf.js).
// buildAdvisorPdf(doc, autoTable, model): phần VẼ, chạy thử được bằng Node. downloadAdvisorPdf: dùng ở trình duyệt.
import { registerReportFonts, loadReportFonts } from './reportPdf'

const FONT = 'NotoSans'
const PAGE_W = 210
const M = 15
const W = PAGE_W - M * 2

const write = (doc, text, x, y, { size = 10, bold = false, align = 'left', color = [0, 0, 0] } = {}) => {
  doc.setFont(FONT, bold ? 'bold' : 'normal')
  doc.setFontSize(size)
  doc.setTextColor(...color)
  doc.text(String(text ?? ''), x, y, { align })
}

// Đoạn văn tự xuống dòng; trả về y sau đoạn
const paragraph = (doc, text, x, y, width, { size = 10, bold = false, gap = 1.5 } = {}) => {
  doc.setFont(FONT, bold ? 'bold' : 'normal')
  doc.setFontSize(size)
  doc.setTextColor(0)
  const lines = doc.splitTextToSize(String(text || ''), width)
  const lh = size * 0.3528 * gap
  lines.forEach((l, i) => doc.text(l, x, y + i * lh))
  return y + Math.max(1, lines.length) * lh
}

// Tiêu ngữ hai cột ở đầu trang, mỗi bên có gạch chân ngắn
const letterhead = (doc, header, size) => {
  const centers = { left: M + W * 0.25, right: M + W * 0.75 }
  let bottom = 0
  for (const side of ['left', 'right']) {
    let y = M + 4
    for (const [text, bold] of header[side]) {
      write(doc, text, centers[side], y, { size, bold, align: 'center' })
      y += 4.6
    }
    doc.setLineWidth(0.3)
    doc.line(centers[side] - 18, y - 2.6, centers[side] + 18, y - 2.6)
    bottom = Math.max(bottom, y)
  }
  return bottom
}

const signature = (doc, signer, y) => {
  const x = M + W * 0.75
  write(doc, signer.title, x, y, { size: 11, bold: true, align: 'center' })
  write(doc, signer.name, x, y + 30, { size: 11, bold: true, align: 'center' })
}

const drawTranscript = (doc, autoTable, m) => {
  letterhead(doc, {
    left: [['UNIVERSITY OF ECONOMICS HO CHI MINH CITY', false], ['ISB INTERNATIONAL EDUCATION INSTITUTE', true]],
    right: [['THE SOCIALIST REPUBLIC OF VIETNAM', true], ['Independence - Freedom - Happiness', true]],
  }, 9)
  write(doc, `Ho Chi Minh City, ${m.date}`, M + W * 0.75, 36, { size: 9, align: 'center' })
  write(doc, m.title, PAGE_W / 2, 47, { size: 15, bold: true, align: 'center' })

  let y = 57
  write(doc, "Student's full name:", M, y)
  const nameEnd = paragraph(doc, m.fullName, M + 46, y, 70, { bold: true })
  write(doc, 'ID Number:', 135, y)
  write(doc, m.idNo, 165, y, { bold: true })
  y = Math.max(y + 6, nameEnd + 0.7)
  write(doc, 'Date of birth:', M, y)
  write(doc, m.dob, M + 46, y, { bold: true })
  y += 6
  if (m.program) {
    write(doc, m.program.label, M, y)
    y = Math.max(y + 6, paragraph(doc, m.program.value, M + 46, y, W - 46, { bold: true }) + 0.7)
    write(doc, 'Language of Instruction:', M, y)
    write(doc, 'English', M + 46, y, { bold: true })
    write(doc, 'Mode of Study:', 135, y)
    write(doc, 'Full time', 165, y, { bold: true })
    y += 6
  }

  autoTable(doc, {
    startY: y,
    head: [['No.', 'Unit Name', 'Credit', 'Mark', 'Grade', 'Note']],
    body: m.rows,
    theme: 'grid',
    margin: { left: M, right: M, top: M, bottom: M },
    styles: { font: FONT, fontSize: 9.5, cellPadding: 1.8, textColor: 20, lineColor: [80, 80, 80], lineWidth: 0.2, valign: 'middle' },
    headStyles: { font: FONT, fontStyle: 'bold', halign: 'center', fillColor: [230, 184, 183], textColor: 0 },
    columnStyles: {
      0: { cellWidth: 12, halign: 'center' }, 1: { cellWidth: 94 }, 2: { cellWidth: 17, halign: 'center' },
      3: { cellWidth: 18, halign: 'center' }, 4: { cellWidth: 17, halign: 'center' }, 5: { cellWidth: 22, halign: 'center' },
    },
    rowPageBreak: 'avoid',
  })
  y = doc.lastAutoTable.finalY + 12
  // Khối chữ ký + chú thích thang điểm cần ~55mm
  if (y + 55 > 297 - M) { doc.addPage(); y = M + 8 }
  signature(doc, m.signer, y)
  y += 42
  write(doc, 'Notes:', M, y, { size: 9 })
  paragraph(doc, m.scaleNote, M, y + 4.5, W, { size: 8.5 })
}

const drawCertificate = (doc, m) => {
  let y = letterhead(doc, m.header, 9) + 4
  write(doc, m.date, M + W * 0.75, y, { size: 10, align: 'center' })
  y += 22
  write(doc, m.title, PAGE_W / 2, y, { size: 16, bold: true, align: 'center' })
  y += 11
  for (const line of m.subtitle) {
    write(doc, line, PAGE_W / 2, y, { size: 11.5, align: 'center' })
    y += 6
  }
  y += 10
  for (const row of m.fields) {
    let bottom = y + 6
    row.forEach((cell, i) => {
      if (!cell) return
      const x = i === 0 ? M + 2 : 128
      const labelW = i === 0 ? 30 : 35
      write(doc, cell[0], x, y, { size: 11 })
      bottom = Math.max(bottom, paragraph(doc, cell[1], x + labelW, y, i === 0 ? 128 - x - labelW - 3 : PAGE_W - M - x - labelW, { size: 11 }) + 2)
    })
    y = bottom + 2
  }
  y += 6
  for (const p of m.paragraphs) y = paragraph(doc, p, M + 2, y, W - 4, { size: 11, gap: 1.7 }) + 4
  signature(doc, m.signer, y + 8)
}

const drawProgress = (doc, autoTable, m) => {
  const purple = [153, 0, 255]
  write(doc, m.program, M, M + 6, { size: 16, bold: true, color: purple })
  write(doc, 'STUDENT PROFILE', PAGE_W / 2, M + 18, { size: 14, bold: true, align: 'center' })

  const L = M + 35 // mép phải nhãn cột trái
  const R = 142    // mép phải nhãn cột phải
  let y = M + 30
  // Một hàng: [nhãn, giá trị] bên trái và (tùy chọn) bên phải; giá trị dài tự xuống dòng
  const line = (left, right, opts = {}) => {
    let bottom = y + 6
    for (const [cell, labelX, width] of [[left, L, right ? R - L - 36 : PAGE_W - M - L - 3], [right, R, PAGE_W - M - R - 3]]) {
      if (!cell) continue
      write(doc, cell[0], labelX, y, { size: 9.5, align: 'right', color: opts.muted ? [102, 102, 102] : [0, 0, 0] })
      bottom = Math.max(bottom, paragraph(doc, cell[1], labelX + 3, y, width, { size: 9.5, bold: true }) + 1.5)
    }
    y = bottom
  }

  line(['Student ID:', m.studentId], ['Date of Entry:', m.entryDate])
  line(['Full Name:', m.fullName], ['Program:', m.prg])
  y += 3
  doc.setFillColor(243, 243, 243)
  doc.rect(M, y - 4.5, W, 6.5, 'F')
  write(doc, 'I. GENERAL INFORMATION', M + 1, y, { size: 10, color: purple })
  y += 8
  line(['School Mail:', m.schoolMail])
  line(['English Test:', m.englishTest], ['Test Date:', m.testDate])
  line(['L/R/W/S:', m.bands], ['Submission:', m.submission], { muted: true })
  y += 3
  line(['University:', m.university])
  line(['Specialization:', m.specialization])
  y += 3
  line(['Company:', m.company])
  line(['Position:', m.position])
  y += 3
  line(['Tuition Fee:', m.tuitionFee], ['TTL Enrolled:', ''])
  line(['TTL Paid:', ''], ['Overdue:', ''])
  y += 3
  line(['Payment Method:', ''])
  // Như công thức trong mẫu: không có dữ liệu thì ẩn luôn nhãn
  if (m.scholarship) line(['Reg for Scholarship:', m.scholarship])
  if (m.preMba) line(['Pre MBA:', m.preMba])
  y += 3
  write(doc, 'Scholarship Received:', L, y, { size: 9.5, align: 'right' })
  autoTable(doc, {
    startY: y + 3,
    head: [['Quarter', 'Type', 'Amount']],
    body: [['', '', ''], ['', '', ''], ['', '', '']],
    theme: 'grid',
    margin: { left: M, right: M },
    styles: { font: FONT, fontSize: 9, cellPadding: 1.8, lineColor: [180, 180, 180], lineWidth: 0.2 },
    headStyles: { font: FONT, fontStyle: 'bold', halign: 'center', fillColor: [255, 255, 255], textColor: [0, 0, 255] },
  })
}

export const buildAdvisorPdf = (doc, autoTable, model) => {
  if (model.type === 'transcript') drawTranscript(doc, autoTable, model)
  else if (model.type === 'certificate') drawCertificate(doc, model)
  else drawProgress(doc, autoTable, model)
  return doc
}

export const downloadAdvisorPdf = async (model, fileName) => {
  const [{ jsPDF }, { default: autoTable }, fonts] = await Promise.all([
    import('jspdf'), import('jspdf-autotable'), loadReportFonts(),
  ])
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })
  registerReportFonts(doc, fonts.regular, fonts.bold)
  buildAdvisorPdf(doc, autoTable, model).save(fileName)
}
