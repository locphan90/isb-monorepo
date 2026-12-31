// Báo cáo "Bảng điểm MOET của một khóa" (nút Print MOET ở Academic Admin > Create Course). In ĐÚNG mẫu của Grades (course-grades: cùng cột, tiêu đề, chân trang) nhưng khác ở hai điểm:
//   1) chỉ lấy sinh viên có tbl_student.obj_json.objProfile.MOET = 'MBA' (và cùng domain đang chọn);
//   2) Total = điểm môn này * hệ số + điểm môn CÒN LẠI của cùng module * hệ số của môn đó.
// Module khai ở form Subject (tbl_subject.obj_json.Module: HRM / FIN / MIS), mỗi module có 2 môn. Môn không thuộc module thì báo lỗi.
// Điểm của một môn = A1 + ... + A9 (như báo cáo Grades). Hệ số lấy từ cột coef của CHÍNH khóa đó (tbl_course.coef):
//   - môn này: khóa đang in;
//   - môn còn lại: khóa MỚI NHẤT (id lớn nhất) của môn đó mà sinh viên CÓ ĐIỂM (khóa không có điểm xếp sau). Mã môn so khớp không phân biệt hoa thường.
//     Không tính được thì để trống kết quả, Note nói rõ lý do: 'Not enrolled in <mã>' (không có dòng tbl_grade ở khóa nào của môn đó) hoặc 'No <mã> score' (có dòng nhưng không có điểm).
// tbl_course.coef là kiểu real: ép sang numeric trước khi nhân để round(..., 2) chạy được và 0.4 không thành 0.4000000059.
// Mã môn của khóa là phần đứng trước '_Q' của course_name (tbl_course không có cột mã môn / domain).
import { COURSE_MENU_KEY, COURSE_BUTTONS, MOET_PROGRAM_VALUE } from '~/data/schemas/courseSchema'
import { sortStudentsForExam } from '~/data/transformers/examListModel'
import { resolveMoetModule } from '~/data/transformers/moetModel'
import { quarterOfDate } from '~/data/transformers/subjectTransformer'
import { ACTIVE_OR_NULL_FILTER } from '#core/data/schemas/recordStatus'
import { defineReport } from './defineReport'
import { selectedDomain } from '../studentDomain'
import { loadActiveCourse, assertCourseInDomain } from '../courseSchedule'
import { loadCourseSubjectName } from '../courseSubject'

// Ngày sinh trong DB ('YYYY-MM-DD...' hoặc 'DD/MM/YYYY') -> 'YYYY-MM-DD' như báo cáo Grades; không đọc được thì giữ nguyên
const isoDob = (v) => {
  const t = String(v ?? '').trim()
  let m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(t)
  if (m) return `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`
  m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(t)
  return m ? `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}` : t
}

// Cột `total` của một dòng tbl_grade (alias g): chỉ nhận giá trị đúng dạng số, giá trị lạ coi như trống;
// ô trống tính 0, cả 4 ô A1..A9 đều trống thì total = null (giống báo cáo Grades)
const scoreJoin = (g, alias) => `
    cross join lateral (
      select case when x.a1 is null and x.a2 is null and x.a3 is null and x.a4 is null and x.a5 is null and x.a6 is null and x.a7 is null and x.a8 is null and x.a9 is null then null
                  else coalesce(x.a1, 0) + coalesce(x.a2, 0) + coalesce(x.a3, 0) + coalesce(x.a4, 0) + coalesce(x.a5, 0) + coalesce(x.a6, 0) + coalesce(x.a7, 0) + coalesce(x.a8, 0) + coalesce(x.a9, 0) end as total
      from (select
        case when btrim(${g}.obj_json->'objResult'->>'A1') ~ '^-?\\d+(\\.\\d+)?$' then btrim(${g}.obj_json->'objResult'->>'A1')::numeric end as a1,
        case when btrim(${g}.obj_json->'objResult'->>'A2') ~ '^-?\\d+(\\.\\d+)?$' then btrim(${g}.obj_json->'objResult'->>'A2')::numeric end as a2,
        case when btrim(${g}.obj_json->'objResult'->>'A3') ~ '^-?\\d+(\\.\\d+)?$' then btrim(${g}.obj_json->'objResult'->>'A3')::numeric end as a3,
        case when btrim(${g}.obj_json->'objResult'->>'A4') ~ '^-?\\d+(\\.\\d+)?$' then btrim(${g}.obj_json->'objResult'->>'A4')::numeric end as a4,
        case when btrim(${g}.obj_json->'objResult'->>'A5') ~ '^-?\\d+(\\.\\d+)?$' then btrim(${g}.obj_json->'objResult'->>'A5')::numeric end as a5,
        case when btrim(${g}.obj_json->'objResult'->>'A6') ~ '^-?\\d+(\\.\\d+)?$' then btrim(${g}.obj_json->'objResult'->>'A6')::numeric end as a6,
        case when btrim(${g}.obj_json->'objResult'->>'A7') ~ '^-?\\d+(\\.\\d+)?$' then btrim(${g}.obj_json->'objResult'->>'A7')::numeric end as a7,
        case when btrim(${g}.obj_json->'objResult'->>'A8') ~ '^-?\\d+(\\.\\d+)?$' then btrim(${g}.obj_json->'objResult'->>'A8')::numeric end as a8,
        case when btrim(${g}.obj_json->'objResult'->>'A9') ~ '^-?\\d+(\\.\\d+)?$' then btrim(${g}.obj_json->'objResult'->>'A9')::numeric end as a9
      ) x
    ) ${alias}`

export const courseMoet = defineReport({
  key: 'course-moet',
  menuKey: COURSE_MENU_KEY,
  buttonKey: COURSE_BUTTONS.PRINT_MOET,
  title: 'Course MOET grades',
  params: { course_id: { type: 'int', required: true } },

  // KHÔNG viết chú thích (-- hoặc /* */) trong chuỗi SQL: hàm run_report_query từ chối (REPORT_SQL_REJECTED).
  // Grade theo điểm MOET dùng thang của calc_grade: >= 85 HD, >= 75 D, >= 65 C, >= 50 P, còn lại F; Note chỉ ghi khi không tính được điểm.
  // :partner_code và :student_domain do `prepare` điền (không nhận từ trình duyệt).
  // own = điểm của khóa đang in; partner = điểm môn còn lại, lấy khóa mới nhất của môn đó mà sinh viên có điểm (distinct on mssv).
  sql: `
    with own as (
      select g.mssv, sc.total
      from public.tbl_grade g
      ${scoreJoin('g', 'sc')}
      where g.course_id = (:course_id)::bigint
        and coalesce(g.i_status, 1) = 1
    ),
    partner as (
      select distinct on (g.mssv) g.mssv, sc.total, coalesce(c.coef, 1)::numeric as coef
      from public.tbl_course c
      join public.tbl_grade g on g.course_id = c.id and coalesce(g.i_status, 1) = 1
      ${scoreJoin('g', 'sc')}
      where coalesce(c.i_status, 1) = 1
        and upper(btrim(c.domain)) = upper(btrim(:student_domain))
        and upper(left(btrim(c.course_name), length(btrim(:partner_code)) + 2)) = upper(btrim(:partner_code)) || '_Q'
      order by g.mssv, (sc.total is null), c.id desc
    )
    select
      own.mssv                                                                  as mssv,
      coalesce(nullif(btrim(s.obj_json->'objProfile'->>'FullName'), ''),
               nullif(btrim(s.obj_json->>'FullName'), ''), '')                  as full_name,
      s.obj_json->'objProfile'->>'DOB'                                          as dob,
      r.total                                                                   as course_total,
      case when r.total is null then ''
           when r.total >= 85 then 'HD' when r.total >= 75 then 'D'
           when r.total >= 65 then 'C'  when r.total >= 50 then 'P' else 'F' end as grade,
      case when own.total is null then 'No score in this course'
           when p.mssv is null then 'Not enrolled in ' || :partner_code
           when p.total is null then 'No ' || :partner_code || ' score'
           else '' end                                                          as note
    from own
    join public.tbl_student s on s.mssv = own.mssv
      and s.s_status <> 0
      and upper(btrim(coalesce(s.obj_json->'objProfile'->>'MOET', ''))) = '${MOET_PROGRAM_VALUE}'
      and upper(btrim(coalesce(s.domain, ''))) = upper(btrim(:student_domain))
    join public.tbl_course oc on oc.id = (:course_id)::bigint
    left join partner p on p.mssv = own.mssv
    cross join lateral (
      select case when own.total is null or p.total is null then null
                  else round(own.total * coalesce(oc.coef, 1)::numeric + p.total * p.coef, 2) end as total
    ) r
    order by own.mssv
  `,

  // Giống hệt báo cáo Grades (course-grades) để gửi bộ phận khác; chỉ khác danh sách sinh viên và cách tính Total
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
  style: { headFill: '#7f3030', headText: '#ffffff' },

  prepare: async ({ event, domains }, params) => {
    const domain = await selectedDomain(event)
    params.student_domain = domain
    const course = await loadActiveCourse(event, params.course_id)
    if (!course) throw createError({ statusCode: 404, statusMessage: 'COURSE_NOT_FOUND' })
    await assertCourseInDomain(event, course, domains)

    // Môn đang dùng của domain đang chọn -> module của môn này và môn còn lại của module
    const { data, error } = await useSupabaseAdmin(event)
      .from('tbl_subject')
      .select('subj_code, obj_json')
      .eq('domain', domain)
      .or(ACTIVE_OR_NULL_FILTER)
      .limit(2000)
    if (error) {
      console.error('[course-moet] subject query failed:', error.message)
      throw createError({ statusCode: 500, statusMessage: 'DB_ERROR' })
    }
    const mod = resolveMoetModule(data || [], course.courseName)
    if (!mod.ok) throw createError({ statusCode: 400, statusMessage: mod.message })
    params.partner_code = mod.partnerCode

    const lecturer = course.lecturers.find((l) => l.role === 'Lecturer') || course.lecturers[0]
    return {
      vars: {
        course_name: course.courseName,
        subject_name: await loadCourseSubjectName(event, course, domains, 'course-moet'),
        quarter: quarterOfDate(course.startDate),
        module: mod.module,
        lecturer_name: lecturer?.name || '',
      },
    }
  },

  sort: (rows) => sortStudentsForExam(rows).map((r) => ({ ...r, dob: isoDob(r.dob) })),

  layout: {
    fileName: 'AcademicRecord_MOET_{course_name}',
    header: [
      { text: 'UNIVERSITY OF ECONOMICS HO CHI MINH CITY', align: 'center', size: 9, right: 'THE SOCIALIST REPUBLIC OF VIETNAM', rightAlign: 'center' },
      { text: 'ISB INTERNATIONAL EDUCATION INSTITUTE', align: 'center', size: 9, right: 'Independence - Freedom - Happiness', rightAlign: 'center' },
      { text: 'ACADEMIC RECORD', align: 'center', size: 13, spaceBefore: 10 },
      { text: 'Subject:    {subject_name}', align: 'left', size: 9, right: 'Course:      {course_name}', rightAlign: 'left', spaceBefore: 10 },
      { text: '', size: 9, right: 'Quarter:    {quarter}', rightAlign: 'left' },
    ],
    footer: {
      left:  [{ text: 'Ho Chi Minh City, {today_en}' }, { text: 'Lecturer' }, { text: '{lecturer_name}' }],
      right: [{ text: '' }, { text: '' }, { text: '' }],
      gapMm: 25,
      gapAfter: 2,
    },
  },
})
