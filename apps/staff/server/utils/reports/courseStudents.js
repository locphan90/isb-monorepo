// Báo cáo "Danh sách sinh viên của một khóa" (nút Students ở Academic Admin > Create Course).
// Nguồn: tbl_grade (mỗi dòng = một sinh viên trong một khóa; đang dùng, i_status = 1 hoặc null, đúng course_id) nối tbl_student theo mssv (sinh viên còn dùng).
// Dòng tbl_grade trùng (cùng khóa, cùng mssv) chỉ tính một sinh viên.
import { COURSE_MENU_KEY, COURSE_BUTTONS } from '~/data/schemas/courseSchema'
import { dmyDate } from '~/data/transformers/reportModel'
import { defineReport } from './defineReport'
import { selectedDomain } from '../studentDomain'
import { loadActiveCourse, assertCourseInDomain } from '../courseSchedule'

// Tên Việt Nam: sắp theo TÊN (từ cuối) rồi tới họ tên đầy đủ, theo bảng chữ cái tiếng Việt
const collator = new Intl.Collator('vi', { sensitivity: 'base' })
const givenName = (full) => String(full || '').trim().split(/\s+/).pop() || ''

export const courseStudents = defineReport({
  key: 'course-students',
  menuKey: COURSE_MENU_KEY,
  buttonKey: COURSE_BUTTONS.STUDENTS,
  title: 'Course students',
  params: { course_id: { type: 'int', required: true } },

  // FullName nằm trong objProfile (một số bản ghi cũ còn ở gốc obj_json nên lấy cả hai)
  sql: `
    select
      s.mssv                                                        as mssv,
      coalesce(nullif(btrim(s.obj_json->'objProfile'->>'FullName'), ''),
               nullif(btrim(s.obj_json->>'FullName'), ''), '')      as full_name,
      s.obj_json->'objProfile'->>'DOB'                              as dob,
      s.obj_json->'objProfile'->>'Gender'                           as gender,
      s.obj_json->'objProfile'->>'SchoolMail'                       as school_email,
      s.obj_json->'objProfile'->>'PhoneNo'                          as phone,
      ''                                                            as note
    from (
      select distinct g.mssv
      from public.tbl_grade g
      where g.course_id = (:course_id)::bigint
        and coalesce(g.i_status, 1) = 1
    ) e
    join public.tbl_student s on s.mssv = e.mssv and coalesce(s.i_status, 1) <> 0 and upper(btrim(s.domain)) = upper(btrim(:student_domain))
    order by s.mssv
  `,

  columns: [
    { key: 'mssv',         label: 'MSSV',          weight: 1.2 },
    { key: 'full_name',    label: 'Họ và tên',     weight: 2.6 },
    { key: 'dob',          label: 'Ngày sinh',     type: 'date', align: 'center', weight: 1.2 },
    { key: 'gender',       label: 'Giới tính',     align: 'center', weight: 0.9 },
    { key: 'school_email', label: 'Email trường',  weight: 2.6 },
    { key: 'phone',        label: 'Số điện thoại', weight: 1.4 },
    { key: 'note',         label: 'Ghi chú',       weight: 1.6 },
  ],
  showIndex: true,
  totalLabel: 'Tổng số sinh viên',
  orientation: 'landscape',

  // Khóa phải còn dùng và thuộc domain của user (tbl_course không có cột domain nên suy từ mã môn)
  prepare: async ({ event, domains }, params) => {
    params.student_domain = await selectedDomain(event) // chỉ server đặt, client không gửi được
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

  sort: (rows) => [...rows].sort((a, b) =>
    collator.compare(givenName(a.full_name), givenName(b.full_name)) || collator.compare(a.full_name, b.full_name)),

  layout: {
    fileName: 'DS_SinhVien_{course_name}',
    // 7 ô đầu báo cáo (sửa trực tiếp ở đây để đổi mặc định cho báo cáo này)
    header: [
      { text: 'ISB', align: 'left', bold: true, size: 11 },
      { text: 'Địa chỉ: ', align: 'left', size: 10 },
      { text: '', size: 10 },
      { text: 'DANH SÁCH SINH VIÊN LỚP {course_name}', align: 'center', bold: true, size: 14 },
      { text: 'Môn học: {subject}', align: 'center', size: 11 },
      { text: 'Thời gian: {start_date} – {end_date}', align: 'center', size: 10 },
      { text: '', size: 10 },
    ],
    // 3 ô bên trái + 3 ô bên phải ở cuối báo cáo
    footer: {
      left:  [{ text: '' }, { text: 'Người lập biểu', bold: true }, { text: '(Ký, ghi rõ họ tên)' }],
      right: [{ text: 'TP. HCM, {today_vn}' }, { text: 'Giám đốc', bold: true }, { text: '(Ký, ghi rõ họ tên)' }],
      gapMm: 25,
      gapAfter: 2, // chỗ ký nằm sau chức danh (dòng 2), trước dòng "(Ký, ghi rõ họ tên)"
    },
  },
})
