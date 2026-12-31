// Báo cáo "Bảng điểm của một sinh viên" (nút View Grades ở Student List / Student Detail của các menu có action view_grades).
// Nguồn: tbl_grade (dòng đang dùng, i_status = 1 hoặc null, đúng mssv) nối tbl_course theo course_id để lấy tên khóa và môn học.
// Cấu trúc obj_json của tbl_grade: { Q, Grade, objResult: { A1, A2, A3, A4, Mdl, Coef, MonRetake } } (giống báo cáo course-grades).
import { isValidMssv } from '~/data/transformers/studentJson'
import { defineReport } from './defineReport'
import { assertStudentDomain, selectedDomain } from '../studentDomain'
import { requireStudentAccess } from '../students'

const GRADES_ACTION = 'view_grades' // khớp key action trong data/schemas/studentActions.js

export const studentGrades = defineReport({
  key: 'student-grades',
  title: 'Student grades',
  // menu_key: menu (phòng ban) đang bấm. Quyền kiểm theo menu đó + nút view_grades; menu không có action này thì bị từ chối.
  params: {
    mssv: { type: 'text', required: true, max: 40 },
    menu_key: { type: 'text', required: true, max: 80 },
  },
  authorize: (event, params) => requireStudentAccess(event, params.menu_key, GRADES_ACTION),

  // Điểm A1..A9 có thể là số hoặc chuỗi trong JSON: chỉ nhận giá trị đúng dạng số, giá trị lạ coi như trống (không làm hỏng cả báo cáo).
  // CourseTotal = A1 + ... + A9 (ô trống tính 0; cả 4 ô đều trống thì để trống).
  // Khóa không còn trong tbl_course thì vẫn hiện dòng điểm, Course / Subject để trống.
  sql: `
    select
      coalesce(nullif(btrim(c.course_name), ''), '')             as course_name,
      coalesce(nullif(btrim(c.subject), ''), '')                 as subject,
      n.a1                                                       as a1,
      n.a2                                                       as a2,
      n.a3                                                       as a3,
      n.a4                                                       as a4,
      n.a5                                                       as a5,
      n.a6                                                       as a6,
      n.a7                                                       as a7,
      n.a8                                                       as a8,
      case when n.a1 is null and n.a2 is null and n.a3 is null and n.a4 is null and n.a5 is null and n.a6 is null and n.a7 is null and n.a8 is null and n.a9 is null then null
           else coalesce(n.a1, 0) + coalesce(n.a2, 0) + coalesce(n.a3, 0) + coalesce(n.a4, 0) + coalesce(n.a5, 0) + coalesce(n.a6, 0) + coalesce(n.a7, 0) + coalesce(n.a8, 0) + coalesce(n.a9, 0)
      end                                                        as course_total,
      coalesce(nullif(btrim(g.obj_json->>'Grade'), ''), '')      as grade
    from public.tbl_grade g
    left join public.tbl_course c on c.id = g.course_id
    cross join lateral (
      select
        case when btrim(g.obj_json->'objResult'->>'A1') ~ '^-?\\d+(\\.\\d+)?$' then btrim(g.obj_json->'objResult'->>'A1')::numeric end as a1,
        case when btrim(g.obj_json->'objResult'->>'A2') ~ '^-?\\d+(\\.\\d+)?$' then btrim(g.obj_json->'objResult'->>'A2')::numeric end as a2,
        case when btrim(g.obj_json->'objResult'->>'A3') ~ '^-?\\d+(\\.\\d+)?$' then btrim(g.obj_json->'objResult'->>'A3')::numeric end as a3,
        case when btrim(g.obj_json->'objResult'->>'A4') ~ '^-?\\d+(\\.\\d+)?$' then btrim(g.obj_json->'objResult'->>'A4')::numeric end as a4,
        case when btrim(g.obj_json->'objResult'->>'A5') ~ '^-?\\d+(\\.\\d+)?$' then btrim(g.obj_json->'objResult'->>'A5')::numeric end as a5,
        case when btrim(g.obj_json->'objResult'->>'A6') ~ '^-?\\d+(\\.\\d+)?$' then btrim(g.obj_json->'objResult'->>'A6')::numeric end as a6,
        case when btrim(g.obj_json->'objResult'->>'A7') ~ '^-?\\d+(\\.\\d+)?$' then btrim(g.obj_json->'objResult'->>'A7')::numeric end as a7,
        case when btrim(g.obj_json->'objResult'->>'A8') ~ '^-?\\d+(\\.\\d+)?$' then btrim(g.obj_json->'objResult'->>'A8')::numeric end as a8,
        case when btrim(g.obj_json->'objResult'->>'A9') ~ '^-?\\d+(\\.\\d+)?$' then btrim(g.obj_json->'objResult'->>'A9')::numeric end as a9
    ) n
    where g.mssv = (:mssv)
      and upper(btrim(g.domain)) = upper(btrim(:student_domain))
      and coalesce(g.i_status, 1) = 1
    order by c.start_date nulls last, g.id
  `,

  columns: [
    { key: 'course_name',  label: 'Course',      weight: 2.4 },
    { key: 'subject',      label: 'Subject',     weight: 2.6 },
    { key: 'a1',           label: 'A1',          type: 'number', align: 'center', weight: 0.9 },
    { key: 'a2',           label: 'A2',          type: 'number', align: 'center', weight: 0.9 },
    { key: 'a3',           label: 'A3',          type: 'number', align: 'center', weight: 0.9 },
    { key: 'a4',           label: 'A4',          type: 'number', align: 'center', weight: 0.9 },
    { key: 'a5',           label: 'A5',          type: 'number', align: 'center', weight: 0.9 },
    { key: 'a6',           label: 'A6',          type: 'number', align: 'center', weight: 0.9 },
    { key: 'a7',           label: 'A7',          type: 'number', align: 'center', weight: 0.9 },
    { key: 'a8',           label: 'A8',          type: 'number', align: 'center', weight: 0.9 },
    { key: 'course_total', label: 'CourseTotal', type: 'number', align: 'center', weight: 1.3 },
    { key: 'grade',        label: 'Grade',       align: 'center', weight: 0.9 },
  ],
  showIndex: true,
  totalLabel: 'Tổng số môn',
  orientation: 'portrait',

  // Sinh viên phải tồn tại. Tên luôn hiện (như tiêu đề trang chi tiết); Klass chỉ hiện khi menu này được xem nhóm objProfile
  // (System > Student Data Display), để báo cáo không lộ dữ liệu ngoài cấu hình của menu.
  prepare: async ({ event, access }, params) => {
    if (!isValidMssv(params.mssv)) throw createError({ statusCode: 400, statusMessage: 'INVALID_PARAMS' })
    const row = await rpcOrThrow(event, 'get_student', { p_mssv: params.mssv, p_domain: await selectedDomain(event) })
    if (!row) throw createError({ statusCode: 404, statusMessage: 'STUDENT_NOT_FOUND' })

    await assertStudentDomain(event, row)
    params.student_domain = await selectedDomain(event) // chỉ server đặt, client không gửi được

    const profile = row.obj_json?.objProfile || {}
    const fullName = String(profile.FullName || row.obj_json?.FullName || '').trim()
    const klass = access.groups?.includes('objProfile') ? String(profile.Klass || '').trim() : ''
    return {
      vars: {
        full_name: fullName,
        mssv: row.mssv,
        student_line: klass ? `MSSV: ${row.mssv}   Klass: ${klass}` : `MSSV: ${row.mssv}`,
      },
    }
  },

  layout: {
    fileName: 'BangDiem_{mssv}',
    header: [
      { text: 'ISB', align: 'left', bold: true, size: 11 },
      { text: 'Địa chỉ: ', align: 'left', size: 10 },
      { text: '', size: 10 },
      { text: 'BẢNG ĐIỂM SINH VIÊN', align: 'center', bold: true, size: 14 },
      { text: 'Họ và tên: {full_name}', align: 'center', size: 11 },
      { text: '{student_line}', align: 'center', size: 10 },
      { text: '', size: 10 },
    ],
    footer: {
      left:  [{ text: '' }, { text: 'Người lập biểu', bold: true }, { text: '(Ký, ghi rõ họ tên)' }],
      right: [{ text: 'TP. HCM, {today_vn}' }, { text: 'Giám đốc', bold: true }, { text: '(Ký, ghi rõ họ tên)' }],
      gapMm: 25,
      gapAfter: 2,
    },
  },
})
