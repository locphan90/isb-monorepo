// Ghi dữ liệu hồ sơ application vào hai file Excel mẫu (server/assets/application/):
//   Feedback_Application.xlsx (1 sheet)  và  Offer_ApplicationID_TenSV.xlsx (3 sheet P1, P2, P3).
// Mẫu được vá trực tiếp ở mức XML (xlsxPatch.js): chỉ GHI ĐÈ giá trị các ô cần điền — định dạng, ô gộp, công thức, hình mờ / logo
// của mẫu giữ nguyên (nạp rồi ghi lại bằng exceljs làm hỏng hình mờ PSO của thư Offer).
// Dữ liệu đã dựng sẵn ở data/transformers/applicationDocs.js (hàm thuần); file này chỉ lo việc ghi ô.
// Muốn đổi vị trí ô cần điền khi sửa mẫu: sửa các địa chỉ ô ở hai hàm build* bên dưới (mỗi ô có chú thích tên trường).
import { APPLICATION_TEMPLATES } from '~/data/schemas/applicationDocs'
import { patchXlsx } from './xlsxPatch'

// Nạp file mẫu (Buffer) từ server assets (Nitro đóng gói cùng bản build, kể cả trên Vercel)
export const loadApplicationTemplate = async (kind) => {
  const path = APPLICATION_TEMPLATES[kind]
  const raw = path ? await useStorage('assets:server').getItemRaw(path) : null
  if (!raw) {
    console.error('[application] template not found:', path)
    throw createError({ statusCode: 500, statusMessage: 'TEMPLATE_MISSING' })
  }
  return Buffer.isBuffer(raw) ? raw : Buffer.from(raw)
}

const blank = (v) => (v === '' || v === undefined ? null : v)

// ── Feedback ────────────────────────────────────────────────────────────────────────────────────
export const buildFeedbackWorkbook = (model, templateBuffer) =>
  patchXlsx(templateBuffer, {
    sheets: {
      Sheet1: {
        B1: blank(model.fullName),                              // Full Name
        B2: blank(model.company),                               // Company
        A5: blank(model.university),                            // University
        D5: blank(model.preMba),                                // Pre MBA
        D7: blank(model.requirementTitle),                      // "MBA <PRG> English requirement"
        A8: blank(model.englishCertificate),                    // English Certificate
        D8: blank(model.englishResult),                         // Qualified / Unqualified / To be verified
      },
    },
    styleFrom: { Sheet1: { B1: 'A1', B2: 'A2' } },              // B1 / B2 chưa có định dạng trong mẫu: dùng định dạng nhãn bên trái
  })

// ── Offer ───────────────────────────────────────────────────────────────────────────────────────
export const buildOfferWorkbook = (model, templateBuffer) => {
  // Ba đợt đóng học phí là công thức của mẫu: Installment 1 = Tuition / 3 - Amount to accept; 2 và 3 = Tuition / 3.
  // Ghi lại công thức kèm giá trị tạm đúng (Excel vẫn tính lại khi mở) để chương trình đọc file không thấy số cũ của mẫu.
  const third = model.tuition === null ? null : model.tuition / 3
  const first = third === null ? null : third - (model.amountToAccept ?? 0)
  const amountText = model.amountToAccept === null ? '' : `${model.amountToAccept.toLocaleString('en-US')}VND`
  const toLine = `To: ${model.fullName}`

  return patchXlsx(templateBuffer, {
    sheets: {
      P1: {
        // Thông tin người nhận + mã / ngày
        A4: toLine,
        A5: blank(model.email),
        A6: blank(model.phone),
        A7: blank(model.country),
        G4: model.applicationId,                                // Application ID
        G6: { date: model.date },                               // Date (ngày in)
        A9: model.dear ? `Dear ${model.dear},` : 'Dear Applicant,',
        A10:
          'Congratulations on your admission to the MBA program! We are pleased to inform you that your application is successful, ' +
          `and you have been conditionally admitted to the ${model.programName}.`,

        // Student Details / Program Details
        B14: blank(model.fullName),
        F14: { date: model.dob },                               // Date of Birth
        A17: model.programName,
        C18: null,                                              // Orientation Date: chưa có nguồn dữ liệu, nhập tay trong Excel
        C19: model.tuition,                                     // Tuition fee (sau Adhoc Discount)
        F19: model.exempted,                                    // Exempted courses
        C21: model.amountToAccept,                              // Amount to accept offer
        C22: { formula: '(C19/3)-C21', result: first ?? '' },
        C23: { formula: 'C19/3', result: third ?? '' },
        C24: { formula: 'C19/3', result: third ?? '' },
        E22: null, E23: null, E24: null,                        // Due date các đợt: chưa có nguồn dữ liệu

        // Scholarship: chỉ biết có đăng ký hay không; số tiền / điều kiện nhân viên điền tay
        E26: model.scholarship.excellentGraduate,
        E27: model.scholarship.englishScholarship,
        ...(model.englishScholarshipTicked ? {} : { C27: null }), // mẫu có sẵn "IELTS 6.5": chỉ giữ khi có đăng ký
        E28: model.scholarship.isbAlumni,
        E29: model.scholarship.uehAlumni,

        // Admission Conditions: hạn nộp chưa có nguồn dữ liệu -> để trống; công thức E35 / E37 của mẫu phụ thuộc E33 nên bọc IF
        // để không hiện ngày 0/1900 khi E33 trống.
        E33: null,
        E35: { formula: 'IF(E33="","",E33)', result: '' },
        E37: { formula: 'IF(E33="","",EDATE(E33,12))', result: '' },
        A36: model.preMba,                                      // Pre-MBA Certificate
      },
      P2: {
        // A3:A6, G3, G5 là công thức lấy từ P1: cập nhật giá trị tạm cho khớp
        A3: { formula: "'P1'!A4", result: toLine },
        A4: { formula: "'P1'!A5", result: model.email },
        A5: { formula: "'P1'!A6", result: model.phone },
        A6: { formula: "'P1'!A7", result: model.country },
        G3: { formula: "'P1'!G4", result: model.applicationId },
        D11: blank(amountText),                                 // Enrollment fee = Amount to accept
        F11: { formula: 'D11', result: amountText },
        F12: { formula: 'F11', result: amountText },
        F13: null,                                              // Due date for payment: chưa có nguồn dữ liệu
      },
    },
    // Ô trống trong mẫu mượn định dạng của ô cùng loại: giá trị Exempted courses lấy kiểu của nhãn bên trái
    styleFrom: { P1: { F19: 'C19' } },
  })
}
