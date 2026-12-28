// Tiện ích cho danh sách / sửa khóa ở Create Course.
export const COURSE_LIST_COLUMNS = 'id, domain, course_name, subject, coef, rate, obj_rate, pic, start_date, end_date, obj_lecturer, grade_locked, updated_at'

const num = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0)

// obj_lecturer là mảng giảng viên; khóa tạo ngoài form có thể là {} (mặc định của cột) nên coi như rỗng
export const courseLecturersOf = (row) =>
  (Array.isArray(row.obj_lecturer) ? row.obj_lecturer : [])
    .filter((l) => l?.email)
    .map((l) => ({
      id: l.id || '',
      created_by: l.created_by || '',
      hours_by: l.hours_by || '',
      email: String(l.email).trim().toLowerCase(),
      name: l.name || l.email,
      role: l.role || '',
      cost_up: num(l.cost_up),
      cost_qty: num(l.cost_qty),
      noofsection: num(l.noofsection),
      individual_payment: l.individual_payment === 'Yes' ? 'Yes' : 'No', // dòng cũ chưa có thì là 'No'
      start_date: String(l.start_date || '').slice(0, 10),
      end_date: String(l.end_date || '').slice(0, 10),
      other_costs: (Array.isArray(l.other_costs) ? l.other_costs : []).map((c) => ({
        id: c?.id || '',
        created_by: c?.created_by || '',
        type: c?.type || '',
        unit: c?.unit || '',
        unit_price: num(c?.unit_price),
        qty: num(c?.qty),
      })),
    }))

// obj_rate là mảng Rate đã chọn lúc tạo khóa (bản chụp); khóa cũ / khóa tạo ngoài form có thể là null hoặc {} nên coi như rỗng
export const courseRatesOf = (row) =>
  (Array.isArray(row.obj_rate) ? row.obj_rate : [])
    .filter((r) => Number.isFinite(Number(r?.rate)))
    .map((r) => ({
      id: Number(r.id) || 0,
      subjectType: r.subjectType || '',
      rate: Number(r.rate),
      validFrom: r.validFrom || '',
      validThru: r.validThru || '',
    }))

// Dòng tbl_course -> dữ liệu trả cho trình duyệt; status: ended / upcoming / running theo ngày hôm nay (giờ Việt Nam)
export const toCourseRow = (row, today) => {
  const startDate = toDateOnly(row.start_date)
  const endDate = toDateOnly(row.end_date)
  return {
    id: Number(row.id),
    courseName: row.course_name,
    subject: row.subject || '',
    coef: row.coef == null ? null : Number(row.coef),
    rate: row.rate == null ? null : Number(row.rate),
    rates: courseRatesOf(row),
    pic: row.pic || '',
    startDate,
    endDate,
    status: endDate && endDate < today ? 'ended' : startDate && startDate > today ? 'upcoming' : 'running',
    lecturers: courseLecturersOf(row),
    gradeLocked: row.grade_locked === true,
  }
}
