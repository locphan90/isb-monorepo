// Dựng file Excel "List for exam" theo template List_For_Exam (xem apps/staff/docs hoặc file mẫu của người dùng):
//   D1, D2... : LIST OF STUDENTS (No., Full Name, Student ID, DOB, Notes), mỗi sheet một nhóm
//   S1, S2... : bảng ký tên (No., Full Name, Student ID, DOB, No Of Sheets, Signature, Note) + khung Proctors' Full Names
// Sheet S lấy dữ liệu bằng công thức từ sheet D tương ứng (sửa tên ở D thì S đổi theo, như template); ô Subject / Date / Time / Room
// của mọi sheet lấy từ D1 nên chỉ cần điền một lần ở D1.
// Dùng exceljs vì cần giữ viền, font, khổ giấy (thư viện xlsx bản miễn phí không ghi được định dạng ô).
import ExcelJS from 'exceljs'

const THIN = { style: 'thin' }
const BORDER = { top: THIN, left: THIN, bottom: THIN, right: THIN }
const arial = (extra = {}) => ({ name: 'Arial', size: 10, ...extra })
const calibri = (size, extra = {}) => ({ name: 'Calibri', size, ...extra })
const DATE_FMT = 'd-mmm-yy'
const FIRST_ROW = 11          // dòng sinh viên đầu tiên (như template)
const MIN_PROCTOR_ROW = 37    // dòng "Proctors' Full Names" tối thiểu (như template)

const link = (sheetName, address, result) => ({ formula: `'${sheetName}'!${address}`, result })

const setupPage = (ws) => {
  ws.pageSetup = {
    paperSize: 9, orientation: 'portrait',
    fitToPage: true, fitToWidth: 1, fitToHeight: 0,
    margins: { left: 0.7, right: 0.7, top: 0.75, bottom: 0.75, header: 0.3, footer: 0.3 },
  }
  ws.views = [{ state: 'normal', showGridLines: true }]
}

// Phần đầu giống nhau của sheet D và S. sign = true: bố cục sheet S (rộng hơn: có ba cột nữa)
const writeHead = (ws, { sign, subjectCell, dateCells }) => {
  const rightCol = sign ? 'F' : 'D'
  ws.mergeCells(sign ? 'A1:C1' : 'A1:B1')
  ws.mergeCells(sign ? 'A2:C2' : 'A2:B2')
  ws.getCell('A1').value = 'UNIVERSITY OF ECONOMICS HO CHI MINH CITY'
  ws.getCell('A2').value = 'ISB INTERNATIONAL EDUCATION INSTITUTE'
  ws.getCell(`${rightCol}1`).value = 'THE SOCIALIST REPUBLIC OF VIETNAM'
  ws.getCell(`${rightCol}2`).value = 'Independence - Freedom - Happiness'
  for (const a of ['A1', `${rightCol}1`]) {
    ws.getCell(a).font = arial({ size: 11, bold: true })
    ws.getCell(a).alignment = { horizontal: 'center' }
  }
  for (const a of ['A2', `${rightCol}2`]) {
    ws.getCell(a).font = arial({ size: 11, bold: true, underline: true })
    ws.getCell(a).alignment = { horizontal: 'center' }
  }

  ws.mergeCells(sign ? 'A5:G5' : 'A5:F5')
  ws.getCell('A5').value = 'LIST OF STUDENTS'
  ws.getCell('A5').font = calibri(16, { bold: true })
  ws.getCell('A5').alignment = { horizontal: 'center' }

  ws.mergeCells('A7:D7')
  ws.getCell('A7').value = subjectCell
  ws.getCell('A7').font = calibri(12, { bold: true })
  for (const [address, value] of dateCells) {
    ws.getCell(address).value = value
    ws.getCell(address).font = calibri(12, { bold: true })
  }
}

const styleHeaderRow = (ws, labels) => {
  ws.getRow(10).height = 22.5
  labels.forEach((label, i) => {
    const cell = ws.getRow(10).getCell(i + 1)
    cell.value = label
    cell.font = arial({ size: 11, bold: true })
    cell.alignment = { horizontal: 'center', vertical: 'middle' }
    cell.border = BORDER
  })
}

const styleDataCell = (cell, { align, numFmt } = {}) => {
  cell.font = arial()
  cell.border = BORDER
  cell.alignment = { horizontal: align, vertical: 'middle' }
  if (numFmt) cell.numFmt = numFmt
}

const addListSheet = (wb, group, subjectLine, isMaster, masterName) => {
  const ws = wb.addWorksheet(group.listSheet)
  setupPage(ws)
  ;[6.8, 41.8, 19.5, 15.2, 13.4].forEach((w, i) => { ws.getColumn(i + 1).width = w })
  const link8 = (a) => (isMaster ? (a === 'A8' ? 'Date:' : a === 'C8' ? 'Time:' : 'Room:') : link(masterName, a, a === 'A8' ? 'Date:' : a === 'C8' ? 'Time:' : 'Room:'))
  writeHead(ws, {
    sign: false,
    subjectCell: isMaster ? subjectLine : link(masterName, 'A7', subjectLine),
    dateCells: [['A8', link8('A8')], ['C8', link8('C8')], ['D8', link8('D8')]],
  })
  styleHeaderRow(ws, ['No.', 'Full Name', 'Student ID', 'DOB', 'Notes'])
  group.students.forEach((s, i) => {
    const r = FIRST_ROW + i
    const row = ws.getRow(r)
    row.height = 20.25
    row.getCell(1).value = i + 1
    row.getCell(2).value = s.name
    row.getCell(3).value = s.studentId
    row.getCell(4).value = s.dob === '' ? null : s.dob
    styleDataCell(row.getCell(1), { align: 'center' })
    styleDataCell(row.getCell(2))
    styleDataCell(row.getCell(3))
    styleDataCell(row.getCell(4), { align: 'center', numFmt: DATE_FMT })
    styleDataCell(row.getCell(5), { align: 'center' })
  })
  return ws
}

const addSignSheet = (wb, group, subjectLine, masterName) => {
  const ws = wb.addWorksheet(group.signSheet)
  setupPage(ws)
  ;[6.8, 37.6, 15, 13.8, 12.63, 12.63, 12.63].forEach((w, i) => { ws.getColumn(i + 1).width = w })
  writeHead(ws, {
    sign: true,
    subjectCell: link(masterName, 'A7', subjectLine),
    // Ở sheet S: Date (A8), Time (C8), Room (E8) lấy từ ô Date / Time / Room của D1
    dateCells: [['A8', link(masterName, 'A8', 'Date:')], ['C8', link(masterName, 'C8', 'Time:')], ['E8', link(masterName, 'D8', 'Room:')]],
  })
  styleHeaderRow(ws, ['No.', 'Full Name', 'Student ID', 'DOB', 'No Of Sheets', 'Signature', 'Note'])
  const src = group.listSheet
  group.students.forEach((s, i) => {
    const r = FIRST_ROW + i
    const row = ws.getRow(r)
    row.height = 23.25
    row.getCell(1).value = link(src, `A${r}`, i + 1)
    row.getCell(2).value = link(src, `B${r}`, s.name)
    row.getCell(3).value = link(src, `C${r}`, s.studentId)
    row.getCell(4).value = link(src, `D${r}`, s.dob === '' ? 0 : s.dob)
    styleDataCell(row.getCell(1), { align: 'center' })
    styleDataCell(row.getCell(2))
    styleDataCell(row.getCell(3))
    styleDataCell(row.getCell(4), { align: 'center', numFmt: DATE_FMT })
    styleDataCell(row.getCell(5), { align: 'center' })
    styleDataCell(row.getCell(6), { align: 'center' })
    styleDataCell(row.getCell(7))
  })
  // Khung giám thị
  const last = FIRST_ROW + group.students.length - 1
  const p = Math.max(MIN_PROCTOR_ROW, last + 3)
  ws.getCell(`B${p}`).value = "Proctors' Full Names"
  ws.getCell(`B${p}`).font = calibri(14)
  ws.getCell(`B${p}`).alignment = { horizontal: 'left', vertical: 'top' }
  for (const [offset, n] of [[1, 1], [2, 2]]) {
    ws.getCell(`A${p + offset}`).value = n
    ws.getCell(`A${p + offset}`).font = calibri(11)
    ws.getCell(`A${p + offset}`).alignment = { horizontal: 'center', vertical: 'top' }
  }
  for (let r = p; r <= p + 2; r++) ws.getRow(r).height = 23.25
  return ws
}

// model: kết quả buildExamListModel -> Buffer (nội dung file .xlsx)
export const buildExamListWorkbook = async (model) => {
  const wb = new ExcelJS.Workbook()
  wb.creator = 'ISB'
  wb.created = new Date()
  const masterName = model.groups[0].listSheet
  model.groups.forEach((g, i) => addListSheet(wb, g, model.subjectLine, i === 0, masterName))
  model.groups.forEach((g) => addSignSheet(wb, g, model.subjectLine, masterName))
  // Bắt Excel tính lại công thức khi mở file
  wb.calcProperties = { fullCalcOnLoad: true }
  return Buffer.from(await wb.xlsx.writeBuffer())
}
