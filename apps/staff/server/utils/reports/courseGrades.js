// Báo cáo "Bảng điểm của một khóa" (nút Grades ở Academic Admin > Create Course), mẫu ACADEMIC RECORD:
// No | Student ID | Full Name | DOB | Total | Grade | Note. Total = A1 + ... + A9; Note để trống; sắp theo tên (như List for exam).
// Dòng cuối: nơi/ngày lập, Lecturer và tên giảng viên của khóa.
// Nguồn: tbl_grade (dòng đang dùng, i_status = 1, đúng course_id) nối tbl_student theo mssv để lấy họ tên và ngày sinh.
// Cấu trúc obj_json của tbl_grade: { Q, Grade, objResult: { A1, A2, A3, A4, Mdl, Coef, MonRetake } }.
import { COURSE_MENU_KEY, COURSE_BUTTONS } from '~/data/schemas/courseSchema'
import { sortStudentsForExam } from '~/data/transformers/examListModel'
import { quarterOfDate } from '~/data/transformers/subjectTransformer'
import { defineReport } from './defineReport'
import { selectedDomain } from '../studentDomain'
import { loadActiveCourse, assertCourseInDomain } from '../courseSchedule'
import { loadCourseSubjectName } from '../courseSubject'

// Ngày sinh trong DB ('YYYY-MM-DD...' hoặc 'DD/MM/YYYY') -> 'YYYY-MM-DD' như mẫu; không đọc được thì giữ nguyên
const isoDob = (v) => {
  const t = String(v ?? '').trim()
  let m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(t)
  if (m) return `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`
  m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(t)
  return m ? `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}` : t
}

export const courseGrades = defineReport({
  key: 'course-grades',
  menuKey: COURSE_MENU_KEY,
  buttonKey: COURSE_BUTTONS.GRADES,
  title: 'Course grades',
  params: { course_id: { type: 'int', required: true } },

  // Điểm A1..A9 có thể là số hoặc chuỗi trong JSON: chỉ nhận giá trị đúng dạng số, giá trị lạ coi như trống (không làm hỏng cả báo cáo).
  // CourseTotal = A1 + ... + A9 (ô trống tính 0; cả 4 ô đều trống thì để trống).
  // Sinh viên không còn trong tbl_student (hoặc đã xóa mềm) vẫn hiện, tên và ngày sinh để trống; chỉ lấy điểm và hồ sơ đúng domain đang chọn.
  // KHÔNG viết chú thích (-- hoặc /* */) trong chuỗi SQL bên dưới: hàm run_report_query từ chối (REPORT_SQL_REJECTED).
  sql: `
    select
      g.mssv                                                     as mssv,
      coalesce(nullif(btrim(s.obj_json->'objProfile'->>'FullName'), ''),
               nullif(btrim(s.obj_json->>'FullName'), ''), '')   as full_name,
      s.obj_json->'objProfile'->>'DOB'                           as dob,
      case when n.a1 is null and n.a2 is null and n.a3 is null and n.a4 is null and n.a5 is null and n.a6 is null and n.a7 is null and n.a8 is null and n.a9 is null then null
           else coalesce(n.a1, 0) + coalesce(n.a2, 0) + coalesce(n.a3, 0) + coalesce(n.a4, 0) + coalesce(n.a5, 0) + coalesce(n.a6, 0) + coalesce(n.a7, 0) + coalesce(n.a8, 0) + coalesce(n.a9, 0)
      end                                                        as course_total,
      coalesce(nullif(btrim(g.obj_json->>'Grade'), ''), '')      as grade,
      ''                                                         as note
    from public.tbl_grade g
    left join public.tbl_student s on s.mssv = g.mssv and s.s_status <> 0
      and upper(btrim(s.domain)) = upper(btrim(:student_domain))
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
    where g.course_id = (:course_id)::bigint
      and coalesce(g.i_status, 1) = 1
      and upper(btrim(g.domain)) = upper(btrim(:student_domain))
    order by g.mssv, g.id
  `,

  columns: [
    { key: 'mssv',         label: 'Student ID', align: 'center', weight: 2.0 },
    { key: 'full_name',    label: 'Full Name',  align: 'left',   weight: 3.85 },
    { key: 'dob',          label: 'DOB',        align: 'center', weight: 1.65 },
    { key: 'course_total', label: 'Total',      type: 'number', align: 'center', weight: 1.15 },
    { key: 'grade',        label: 'Grade',      align: 'center', weight: 1.3 },
    { key: 'note',         label: 'Note',       align: 'left',   weight: 2.35 },
  ],
  showIndex: true,
  indexLabel: 'No',
  orientation: 'portrait',
  style: { headFill: '#7f3030', headText: '#ffffff' }, // hàng tiêu đề cột màu đỏ đô, chữ trắng như mẫu

  // Khóa phải còn dùng và thuộc domain của user (tbl_course không có cột domain nên suy từ mã môn)
  prepare: async ({ event, domains }, params) => {
    params.student_domain = await selectedDomain(event)
    const course = await loadActiveCourse(event, params.course_id)
    if (!course) throw createError({ statusCode: 404, statusMessage: 'COURSE_NOT_FOUND' })
    await assertCourseInDomain(event, course, domains)
    // Người ký: giảng viên (role Lecturer) đầu tiên của khóa; khóa chưa có thì lấy người đầu tiên, không có ai thì để trống
    const lecturer = course.lecturers.find((l) => l.role === 'Lecturer') || course.lecturers[0]
    return {
      vars: {
        course_name: course.courseName,
        subject_name: await loadCourseSubjectName(event, course, domains, 'course-grades'),
        quarter: quarterOfDate(course.startDate),
        lecturer_name: lecturer?.name || '',
      },
    }
  },

  // Sắp theo tên rồi họ tên (cùng thứ tự với List for exam) và đổi ngày sinh sang YYYY-MM-DD
  sort: (rows) => sortStudentsForExam(rows).map((r) => ({ ...r, dob: isoDob(r.dob) })),

  layout: {
    fileName: 'AcademicRecord_{course_name}',
    // Dòng có `right` là dòng hai cột (trái | phải). Hai dòng cuối: Subject | Course và (trống) | Quarter.
    header: [
      { text: 'UNIVERSITY OF ECONOMICS HO CHI MINH CITY', align: 'center', size: 9, right: 'THE SOCIALIST REPUBLIC OF VIETNAM', rightAlign: 'center' },
      { text: 'ISB INTERNATIONAL EDUCATION INSTITUTE', align: 'center', size: 9, right: 'Independence - Freedom - Happiness', rightAlign: 'center' },
      { text: 'ACADEMIC RECORD', align: 'center', size: 13, spaceBefore: 10 },
      { text: 'Subject:    {subject_name}', align: 'left', size: 9, right: 'Course:      {course_name}', rightAlign: 'left', spaceBefore: 10 },
      { text: '', size: 9, right: 'Quarter:    {quarter}', rightAlign: 'left' },
    ],
    // Chỉ có khối bên trái: nơi/ngày lập, Lecturer, (chỗ ký), tên giảng viên
    footer: {
      left:  [{ text: 'Ho Chi Minh City, {today_en}' }, { text: 'Lecturer' }, { text: '{lecturer_name}' }],
      right: [{ text: '' }, { text: '' }, { text: '' }],
      gapMm: 25,
      gapAfter: 2,
    },
  },
})
