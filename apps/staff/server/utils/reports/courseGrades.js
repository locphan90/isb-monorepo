// Báo cáo "Bảng điểm của một khóa" (nút Grades ở Academic Admin > Create Course).
// Nguồn: tbl_grade (dòng đang dùng, i_status = 1, đúng course_id) nối tbl_student theo mssv để lấy Klass.
// Cấu trúc obj_json của tbl_grade: { Q, Grade, objResult: { A1, A2, A3, A4, Mdl, Coef, MonRetake } }.
import { COURSE_MENU_KEY, COURSE_BUTTONS } from '~/data/schemas/courseSchema'
import { dmyDate } from '~/data/transformers/reportModel'
import { defineReport } from './defineReport'
import { loadActiveCourse, assertCourseInDomain } from '../courseSchedule'

export const courseGrades = defineReport({
  key: 'course-grades',
  menuKey: COURSE_MENU_KEY,
  buttonKey: COURSE_BUTTONS.GRADES,
  title: 'Course grades',
  params: { course_id: { type: 'int', required: true } },

  // Điểm A1..A4 có thể là số hoặc chuỗi trong JSON: chỉ nhận giá trị đúng dạng số, giá trị lạ coi như trống (không làm hỏng cả báo cáo).
  // CourseTotal = A1 + A2 + A3 + A4 (ô trống tính 0; cả 4 ô đều trống thì để trống).
  // Sinh viên không còn trong tbl_student (hoặc đã xóa mềm) vẫn hiện, Klass để trống.
  sql: `
    select
      g.mssv                                                     as mssv,
      coalesce(nullif(btrim(s.obj_json->'objProfile'->>'Klass'), ''), '') as klass,
      coalesce(nullif(btrim(s.obj_json->'objProfile'->>'FullName'), ''), '') as FullName,
      n.a1                                                       as a1,
      n.a2                                                       as a2,
      n.a3                                                       as a3,
      n.a4                                                       as a4,
      case when n.a1 is null and n.a2 is null and n.a3 is null and n.a4 is null then null
           else coalesce(n.a1, 0) + coalesce(n.a2, 0) + coalesce(n.a3, 0) + coalesce(n.a4, 0)
      end                                                        as course_total,
      coalesce(nullif(btrim(g.obj_json->>'Grade'), ''), '')      as grade
    from public.tbl_grade g
    left join public.tbl_student s on s.mssv = g.mssv and coalesce(s.i_status, 1) <> 0
    cross join lateral (
      select
        case when btrim(g.obj_json->'objResult'->>'A1') ~ '^-?\\d+(\\.\\d+)?$' then btrim(g.obj_json->'objResult'->>'A1')::numeric end as a1,
        case when btrim(g.obj_json->'objResult'->>'A2') ~ '^-?\\d+(\\.\\d+)?$' then btrim(g.obj_json->'objResult'->>'A2')::numeric end as a2,
        case when btrim(g.obj_json->'objResult'->>'A3') ~ '^-?\\d+(\\.\\d+)?$' then btrim(g.obj_json->'objResult'->>'A3')::numeric end as a3,
        case when btrim(g.obj_json->'objResult'->>'A4') ~ '^-?\\d+(\\.\\d+)?$' then btrim(g.obj_json->'objResult'->>'A4')::numeric end as a4
    ) n
    where g.course_id = (:course_id)::bigint
      and coalesce(g.i_status, 1) = 1
    order by g.mssv, g.id
  `,

  columns: [
    { key: 'mssv',         label: 'MSSV',        weight: 1.3 },
    { key: 'klass',        label: 'Klass',       weight: 1.8 },
    { key: 'FullName',    label: 'Họ và tên',   weight: 2.0 },
    { key: 'a1',           label: 'A1',          type: 'number', align: 'center', weight: 0.9 },
    { key: 'a2',           label: 'A2',          type: 'number', align: 'center', weight: 0.9 },
    { key: 'a3',           label: 'A3',          type: 'number', align: 'center', weight: 0.9 },
    { key: 'a4',           label: 'A4',          type: 'number', align: 'center', weight: 0.9 },
    { key: 'course_total', label: 'CourseTotal', type: 'number', align: 'center', weight: 1.3 },
    { key: 'grade',        label: 'Grade',       align: 'center', weight: 0.9 },
  ],
  showIndex: true,
  totalLabel: 'Tổng số sinh viên',
  orientation: 'portrait',

  // Khóa phải còn dùng và thuộc domain của user (tbl_course không có cột domain nên suy từ mã môn)
  prepare: async ({ event, domains }, params) => {
    const course = await loadActiveCourse(event, params.course_id)
    if (!course) throw createError({ statusCode: 404, statusMessage: 'COURSE_NOT_FOUND' })
    await assertCourseInDomain(event, course, domains)
    return {
      vars: {
        course_name: course.courseName,
        subject: course.subject,
        start_date: dmyDate(course.startDate),
        end_date: dmyDate(course.endDate),
      },
    }
  },

  layout: {
    fileName: 'BangDiem_{course_name}',
    header: [
      { text: 'ISB', align: 'left', bold: true, size: 11 },
      { text: 'Địa chỉ: ', align: 'left', size: 10 },
      { text: '', size: 10 },
      { text: 'BẢNG ĐIỂM LỚP {course_name}', align: 'center', bold: true, size: 14 },
      { text: 'Môn học: {subject}', align: 'center', size: 11 },
      { text: 'Thời gian: {start_date} – {end_date}', align: 'center', size: 10 },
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
