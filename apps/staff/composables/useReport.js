// Lớp mỏng cho báo cáo dùng chung: tải dữ liệu báo cáo, dựng model, xuất PDF. Lỗi được đổi thành câu tiếng Anh để page hiện snackbar.
import { reportRepository } from '~/data/repositories/reportRepository'
import { buildReportModel } from '~/data/transformers/reportModel'
import { downloadReportPdf, openReportPdf } from '~/utils/reportPdf'

const ERROR_MESSAGES = {
  REPORT_NOT_FOUND: 'This report does not exist.',
  NO_STUDENTS: 'This course has no students yet.',
  COURSE_NOT_FOUND: 'Course not found.',
  STUDENT_NOT_FOUND: 'Student not found.',
  ACTION_NOT_AVAILABLE_FOR_MENU: 'This report is not available from this menu.',
  FORBIDDEN: 'You do not have permission to view this report.',
  INVALID_PARAMS: 'The report parameters are invalid.',
  FONT_LOAD_FAILED: 'Could not load the PDF font. Please try again.',
}

export const reportErrorMessage = (e) => {
  const text = [e?.data?.statusMessage, e?.statusMessage, e?.message].filter(Boolean).join(' | ')
  const code = Object.keys(ERROR_MESSAGES).find((c) => text.includes(c))
  return code ? ERROR_MESSAGES[code] : 'Something went wrong. Please try again.'
}

export const useReport = () => {
  // Lấy dữ liệu báo cáo từ server
  async function runReport(reportKey, params = {}) {
    try {
      return await reportRepository.run(reportKey, params)
    } catch (e) {
      throw new Error(reportErrorMessage(e))
    }
  }

  // result: kết quả của runReport; edits: { header, footer, orientation, fileName } người dùng đã sửa (bỏ trống = dùng mặc định)
  function toModel(result, edits = {}) {
    const { report, defaults, rows, truncated } = result
    return buildReportModel({
      columns: report.columns,
      rows,
      showIndex: report.showIndex,
      indexLabel: report.indexLabel,
      totalLabel: report.totalLabel,
      style: report.style,
      header: edits.header ?? defaults.header,
      footer: edits.footer ?? defaults.footer,
      orientation: edits.orientation ?? report.orientation,
      fileName: edits.fileName ?? defaults.fileName,
      truncated,
    })
  }

  async function downloadPdf(model) {
    try { await downloadReportPdf(model) } catch (e) { throw new Error(reportErrorMessage(e)) }
  }

  async function openPdf(model) {
    try { return await openReportPdf(model) } catch (e) { throw new Error(reportErrorMessage(e)) }
  }

  // Xuất thẳng ra file PDF bằng nội dung mặc định, không mở khung xem
  async function exportReportPdf(reportKey, params = {}, edits = {}) {
    const result = await runReport(reportKey, params)
    await downloadPdf(toModel(result, edits))
  }

  // Tải file Excel "List for exam" (Create Course > nút Exam list): fileName do trình duyệt đặt, groups = số nhóm
  async function downloadExamList(courseId, groups, fileName) {
    let blob
    try {
      blob = await reportRepository.courseExamList(courseId, groups)
    } catch (e) {
      throw new Error(reportErrorMessage(e))
    }
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = fileName
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  // Tải file Excel "MarkSheet" (Create Course > nút MarkSheet): fileName do trình duyệt đặt
  async function downloadMarkSheet(courseId, fileName) {
    let blob
    try {
      blob = await reportRepository.courseMarkSheet(courseId)
    } catch (e) {
      throw new Error(reportErrorMessage(e))
    }
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = fileName
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  // Tải file Excel "Danh sách sinh viên" (Create Course > nút Students): fileName do trình duyệt đặt
  async function downloadStudentList(courseId, fileName) {
    let blob
    try {
      blob = await reportRepository.courseStudentList(courseId)
    } catch (e) {
      throw new Error(reportErrorMessage(e))
    }
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = fileName
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  return { runReport, toModel, downloadPdf, openPdf, exportReportPdf, downloadExamList, downloadMarkSheet, downloadStudentList }
}
