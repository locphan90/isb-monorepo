// Khai báo các mẫu in của nút Print (menu Student Advisor). Chỉ khai báo, không có logic.
// `key` vừa là mã mẫu gửi lên server, vừa là phần đầu tên file: <key>_<MSSV>_<TenSV>.pdf
// Thứ tự trong mảng = thứ tự hiện trong hộp thoại Print.

export const PRINT_ACTION = 'print_documents' // khớp key action trong studentActions.js (cũng là nút phân quyền)

const DIRECTOR = { title: 'EXECUTIVE DIRECTOR', name: 'Dr. Phan Thi Minh Thu' }
const DEAN = { title: 'EXECUTIVE DEAN', name: 'Assoc. Prof. Tran Ha Minh Quan' }
const MBA_NAME = 'Master of Business Administration'
const PRE_NAME = 'Graduate Certificate in Business Administration'

// Bảng điểm:
//   programLabel / program : dòng 10 của mẫu; hideProgramRows: ẩn dòng 10, 11
//   scope    : 'marked' = chỉ môn đã có điểm | 'academic' = chỉ môn type Academic | 'all' = mọi môn sinh viên đã đăng ký
//   enrolled : môn chưa có điểm ghi Note = 'Enrolled'
//   combine  : false = KHÔNG gộp môn theo module, mỗi môn một dòng với điểm của chính nó (mặc định có gộp)
export const PRINT_DOCUMENTS = [
  { key: 'Transcript_MBA', type: 'transcript', description: 'Academic record (marked units)',
    title: 'ACADEMIC RECORD', programLabel: 'Course:', program: MBA_NAME, scope: 'marked', enrolled: false, signer: DIRECTOR },
  { key: 'Transcript_STUDENT', type: 'transcript', description: 'Student record (marked units)',
    title: 'STUDENT RECORD', hideProgramRows: true, scope: 'marked', enrolled: false, signer: DIRECTOR },
  { key: 'Transcript_WSU', type: 'transcript', description: 'Academic record (Academic units)',
    title: 'ACADEMIC RECORD', programLabel: 'Program:', program: MBA_NAME, scope: 'academic', enrolled: true, signer: DIRECTOR },
  { key: 'Transcript_PRE', type: 'transcript', description: 'Graduate Certificate record (all units)',
    title: 'ACADEMIC RECORD', programLabel: 'Program:', program: PRE_NAME, scope: 'all', enrolled: true, combine: false, signer: DEAN },
  { key: 'Student_Cert_VN', type: 'certificate', variant: 'vn', description: 'Giấy chứng nhận sinh viên (tiếng Việt)' },
  { key: 'Student_Cert_EN', type: 'certificate', variant: 'en', description: 'Certificate of enrolment (English)' },
  { key: 'Cert_Of_Completion', type: 'certificate', variant: 'completion', description: 'Certificate of completion' },
  { key: 'Student_Progress', type: 'progress', description: 'Student profile / progress' },
]

export const getPrintDocument = (key) => PRINT_DOCUMENTS.find((d) => d.key === key) || null

// Hạng do admin nhập tay (không suy ra được từ điểm)
export const SPECIAL_GRADES = ['FNS', 'FCD', 'CF']
export const GRADE_SCALE_NOTE = '0-49: Fail (F), 50-64: Pass (P), 65-74: Credit (C), 75-84: Distinction (D), 85-100: High Distinction (HD)'
