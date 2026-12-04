// Khai báo cho hai file in từ hồ sơ application (menu Admission): Feedback_Application.xlsx và Offer_ApplicationID_TenSV.xlsx.
// Hai file mẫu nằm ở server/assets/application/ (thay file mẫu = đổi mẫu in, giữ nguyên vị trí các ô mà
// server/utils/applicationWorkbooks.js ghi vào). Chỉ khai báo, không có logic — hàm dựng dữ liệu ở data/transformers/applicationDocs.js.

export const APPLICATION_TEMPLATES = {
  feedback: 'application/Feedback_Application.xlsx',
  offer: 'application/Offer_ApplicationID_TenSV.xlsx',
}

// Điểm tối thiểu (ô Test Score) để đạt yêu cầu tiếng Anh đầu vào, theo loại chứng chỉ (English Test).
// Loại chưa khai ở đây (PTE, TOEFL...) in "To be verified" để nhân viên tự đối chiếu — thêm vào đây khi có bảng quy đổi.
// 'Exempted' / 'Exempted+IELTS5.5' (ENGLISH_EXEMPT_TESTS) luôn là Qualified.
export const ENGLISH_MIN_SCORES = { IELTS: 5.5 }
export const ENGLISH_EXEMPT_TESTS = ['Exempted', 'Exempted+IELTS5.5']

// Adhoc Discount là PHẦN TRĂM học phí được giảm (0 - 100); Tuition fee trên thư Offer = Fee x (100 - discount) / 100.
export const ADHOC_DISCOUNT_IS_PERCENT = true

// Chữ in khi không có dữ liệu
export const TEXT_NOT_REQUIRED = 'Not required'
export const TEXT_NOT_SUBMITTED = 'Not submitted'
export const TEXT_NONE = 'None'
export const TEXT_NOT_APPLICABLE = 'N/A'
export const TEXT_SCHOLARSHIP_APPLIED = 'Applied'
