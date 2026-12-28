// Dữ liệu một mẫu in của nút Print (Student Advisor). query: { menuKey, mssv, doc } -> { fileName, model, warnings }
// Quyền: menu + nút print_documents; sinh viên phải thuộc domain đang chọn; menu phải được xem nhóm General Profile.
import { ACTIVE_OR_NULL_FILTER } from '#core/data/schemas/recordStatus'
import { todayVN } from '#core/data/transformers/scheduleDates'
import { PRINT_ACTION, getPrintDocument } from '~/data/schemas/advisorPrintSchema'
import { buildUnits, buildTranscript, buildCertificate, buildProgress, printFileName } from '~/data/transformers/advisorPrintModel'
import { isValidMssv } from '~/data/transformers/studentJson'
import { assertStudentDomain, selectedDomain } from '../../utils/studentDomain'

const must = ({ data, error }) => {
  if (error) {
    console.error('[student-advisor/print]', error.message)
    throw createError({ statusCode: 500, statusMessage: 'DB_ERROR' })
  }
  return data || []
}

export default defineEventHandler(async (event) => {
  const query = getQuery(event)
  const access = await requireStudentAccess(event, query.menuKey, PRINT_ACTION)
  const doc = getPrintDocument(query.doc)
  const mssv = String(query.mssv || '').trim()
  if (!doc || !isValidMssv(mssv)) throw createError({ statusCode: 400, statusMessage: 'INVALID_BODY' })
  if (!access.groups.includes('objProfile')) throw createError({ statusCode: 403, statusMessage: 'PROFILE_GROUP_HIDDEN' })

  const domain = await selectedDomain(event)
  const row = await rpcOrThrow(event, 'get_student', { p_mssv: mssv, p_domain: domain })
  if (!row) throw createError({ statusCode: 404, statusMessage: 'STUDENT_NOT_FOUND' })
  await assertStudentDomain(event, row)

  const objJson = row.obj_json || {}
  const profile = { ...(objJson.objProfile || {}) }
  profile.FullName = String(profile.FullName || objJson.FullName || '').trim()

  // Điểm chỉ cần cho bảng điểm và giấy hoàn thành
  let unitResult = { units: [], warnings: [] }
  if (doc.type === 'transcript' || doc.variant === 'completion') {
    const db = useSupabaseAdmin(event)
    const gradeRows = must(await db.from('tbl_grade').select('id, course_id, obj_json')
      .eq('mssv', row.mssv).eq('domain', domain).or(ACTIVE_OR_NULL_FILTER).limit(1000))
    const ids = [...new Set(gradeRows.map((g) => g.course_id).filter((id) => id !== null))]
    const courseRows = ids.length
      ? must(await db.from('tbl_course').select('id, course_name, subject, coef, start_date').in('id', ids).or(ACTIVE_OR_NULL_FILTER))
      : []
    const subjectRows = must(await db.from('tbl_subject').select('subj_code, prg, obj_json')
      .eq('domain', domain).or(ACTIVE_OR_NULL_FILTER).limit(1000))
    unitResult = buildUnits({ gradeRows, courseRows, subjectRows, prg: profile.PRG, combine: doc.combine !== false })
  }

  const input = { objJson, profile, mssv: row.mssv, today: todayVN(), unitResult, groups: access.groups }
  const built = doc.type === 'transcript' ? buildTranscript(doc, input)
    : doc.type === 'certificate' ? buildCertificate(doc, input)
      : buildProgress(input)

  // Cả 8 mẫu đều ghi chương trình MBA
  if (String(domain).toUpperCase() !== 'MBA') built.warnings.unshift(`These templates are for MBA, but the selected domain is ${domain}.`)

  return { fileName: printFileName(doc.key, row.mssv, profile.FullName), model: built.model, warnings: built.warnings }
})
