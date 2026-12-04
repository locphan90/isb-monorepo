// Hàm THUẦN cho "Exam list" của một khóa (nút Exam list ở Academic Admin > Create Course): chia sinh viên thành các nhóm
// và dựng "model" mà server đổ vào file Excel 4 sheet theo template List_For_Exam (D1, D2... = danh sách; S1, S2... = bảng ký tên).
// Không import Vue / Nuxt / Supabase nên cả server lẫn trang đều dùng được.

export const EXAM_LIST_MAX_GROUPS = 6 // số nhóm (phòng thi) tối đa cho một lần xuất

// Thứ tự trong template List_For_Exam: theo TÊN (từ cuối) rồi tới họ tên đầy đủ, so sánh KHÔNG phân biệt dấu và coi đ như d
// (ĐAN đứng trước DUY, THƯ trước THUỶ, TRÂM trước TRANG). Khác một chút so với bảng chữ cái tiếng Việt của báo cáo Students.
const baseKey = (text) => String(text ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase().trim()
const givenNameOf = (full) => baseKey(full).split(/\s+/).pop() || ''
const cmp = (a, b) => (a < b ? -1 : a > b ? 1 : 0)
export const sortStudentsForExam = (rows) => [...(rows || [])].sort((a, b) =>
  cmp(givenNameOf(a.full_name), givenNameOf(b.full_name)) || cmp(baseKey(a.full_name), baseKey(b.full_name)) || cmp(String(a.mssv), String(b.mssv)))

// Chia đều theo thứ tự sẵn có (danh sách đã sắp theo tên); số dư dồn cho các nhóm đầu: 43 người, 2 nhóm -> 22 + 21.
// Không bao giờ tạo nhóm rỗng: số nhóm tối đa = số sinh viên.
export const splitIntoGroups = (items, groupCount) => {
  const list = Array.isArray(items) ? items : []
  const n = Math.min(Math.max(1, Math.floor(Number(groupCount)) || 1), Math.max(list.length, 1))
  const base = Math.floor(list.length / n)
  const extra = list.length % n
  const groups = []
  let from = 0
  for (let i = 0; i < n; i++) {
    const size = base + (i < extra ? 1 : 0)
    groups.push(list.slice(from, from + size))
    from += size
  }
  return groups
}

// Ngày sinh trong DB (chuỗi 'YYYY-MM-DD...' hoặc 'DD/MM/YYYY') -> Date (UTC, để Excel không lệch ngày); không đọc được thì trả lại nguyên chuỗi
export const parseDob = (value) => {
  const text = String(value ?? '').trim()
  if (!text) return ''
  let y, m, d
  let match = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(text)
  if (match) [, y, m, d] = match
  else if ((match = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(text))) [, d, m, y] = match
  else return text
  const date = new Date(Date.UTC(Number(y), Number(m) - 1, Number(d)))
  const valid = date.getUTCFullYear() === Number(y) && date.getUTCMonth() === Number(m) - 1 && date.getUTCDate() === Number(d)
  return valid ? date : text
}

// MSSV toàn chữ số (không bắt đầu bằng 0) ghi dạng số như template; còn lại giữ chữ
export const toStudentId = (mssv) => {
  const text = String(mssv ?? '').trim()
  return /^[1-9]\d{0,14}$/.test(text) ? Number(text) : text
}

// Tên file an toàn: bỏ dấu tiếng Việt, ký tự lạ -> '_'
export const examListFileName = (courseName) => {
  const base = String(courseName || '')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D')
    .replace(/[^A-Za-z0-9._-]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 80)
  return `List_For_Exam_${base || 'course'}.xlsx`
}

// input: { courseName, subjectName, students: [{ full_name, mssv, dob }] (đã sắp xếp), groupCount }
// -> { fileName, subjectLine, groups: [{ listSheet: 'D1', signSheet: 'S1', students: [{ name, studentId, dob }] }] }
export const buildExamListModel = ({ courseName, subjectName, students, groupCount }) => {
  const groups = splitIntoGroups(students, groupCount).map((part, i) => ({
    listSheet: `D${i + 1}`,
    signSheet: `S${i + 1}`,
    students: part.map((s) => ({
      name: String(s.full_name ?? '').trim(),
      studentId: toStudentId(s.mssv),
      dob: parseDob(s.dob),
    })),
  }))
  return {
    fileName: examListFileName(courseName),
    subjectLine: `Subject: ${String(subjectName || '').trim()}`,
    groups,
  }
}
