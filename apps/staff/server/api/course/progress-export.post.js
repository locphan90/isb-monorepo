// Xuất Excel Progress theo quý (Create Course > nút Progress). body: { domain, quarter: 'YYYYQn' }
// Quyền: menu Create Course + nút progress.
import ExcelJS from 'exceljs'
import { ACTIVE_OR_NULL_FILTER } from '#core/data/schemas/recordStatus'
import { COURSE_MENU_KEY, COURSE_BUTTONS } from '~/data/schemas/courseSchema'
import { buildProgressRows, courseQuarter, isEapCourse, isProgressCourse } from '~/data/transformers/courseProgressModel'

const COLUMNS = [
  { header: 'Klass', key: 'klass', width: 22 },
  { header: 'Course', key: 'course', width: 20 },
  { header: 'Unit Type', key: 'unitType', width: 16 },
  { header: 'Stage', key: 'stage', width: 8 },
  { header: 'Progress', key: 'progress', width: 12 },
  { header: 'Lecturer', key: 'lecturer', width: 36 },
  { header: 'No Of Student', key: 'count', width: 15 },
  { header: 'Q', key: 'q', width: 10 },
  { header: 'PIC', key: 'pic', width: 30 },
]

export default defineEventHandler(async (event) => {
  const { email } = await requireAdminAccess(event, COURSE_MENU_KEY, COURSE_BUTTONS.PROGRESS)
  const body = (await readBody(event)) || {}
  const domain = await resolveSubjectDomain(event, email, body.domain)
  const quarter = String(body.quarter ?? '')
  if (!/^\d{4}Q[1-4]$/.test(quarter)) throwInvalid('Please choose a quarter.')

  const db = useSupabaseAdmin(event)
  // Supabase chỉ trả tối đa 1000 dòng một lần nên đọc theo trang
  const readAll = async (query) => {
    const all = []
    for (let from = 0; ; from += 1000) {
      const { data, error } = await query().order('id').range(from, from + 999)
      if (error) {
        console.error('[course] progress query failed:', error.message)
        throw createError({ statusCode: 500, statusMessage: 'DB_ERROR' })
      }
      all.push(...data)
      if (data.length < 1000) return all
    }
  }
  const chunks = (list) => Array.from({ length: Math.ceil(list.length / 200) }, (_, i) => list.slice(i * 200, i * 200 + 200))

  // select('*') để nhận cả obj_json nếu bảng có
  const courses = (await readAll(() => db.from('tbl_course').select('*').eq('domain', domain)))
    .filter((c) => isProgressCourse(c) && !isEapCourse(c) && courseQuarter(c) === quarter)
  if (!courses.length) throwInvalid(`No courses in ${quarter}.`)

  const subjects = await readAll(() => db.from('tbl_subject').select('id, subj_code, obj_json').eq('domain', domain).or(ACTIVE_OR_NULL_FILTER))

  const grades = []
  for (const ids of chunks(courses.map((c) => c.id))) {
    grades.push(...await readAll(() => db.from('tbl_grade').select('id, course_id, mssv').in('course_id', ids).or(ACTIVE_OR_NULL_FILTER)))
  }
  const klassByMssv = new Map()
  for (const ids of chunks([...new Set(grades.map((g) => g.mssv))])) {
    const students = await readAll(() => db.from('tbl_student').select('id, mssv, obj_json').in('mssv', ids).eq('domain', domain).gt('s_status', 0))
    for (const s of students) klassByMssv.set(s.mssv, String(s.obj_json?.objProfile?.Klass ?? '').trim())
  }

  const rows = buildProgressRows({ courses, subjects, grades, klassByMssv })
  if (!rows.length) throwInvalid(`No courses in ${quarter}.`)

  const wb = new ExcelJS.Workbook()
  const ws = wb.addWorksheet('Progress', { views: [{ state: 'frozen', ySplit: 1 }] })
  ws.columns = COLUMNS
  ws.addRows(rows)
  ws.getRow(1).font = { bold: true }
  ws.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE2E8F0' } }
  ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: COLUMNS.length } }

  setHeader(event, 'Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
  setHeader(event, 'Content-Disposition', `attachment; filename="Progress_${domain}_${quarter}.xlsx"`)
  setHeader(event, 'Cache-Control', 'no-store')
  return Buffer.from(await wb.xlsx.writeBuffer())
})
