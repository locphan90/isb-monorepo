// multipart: menuKey, id, file (không bắt buộc; không có thì tìm trong folder Drive của sinh viên)
import { toEngFields } from '~/data/transformers/englishTest'
import { CERT_MAX_BYTES, findDriveCertificate, readCertificate } from '../../utils/englishCertificate'

// Đủ để tin kết quả đọc từ ảnh: đúng là chứng chỉ, có loại, điểm, ngày thi và tên
const isComplete = (x) => {
  if (!x?.is_english_certificate || !x.family_name) return false
  const f = toEngFields(x)
  return !!(f.EnglishTest && f.EnglishLevel && f.EngTestDate)
}

export default defineEventHandler(async (event) => {
  const parts = (await readMultipartFormData(event)) || []
  const field = (name) => parts.find((p) => p.name === name)
  const { student } = await loadEnglishStudent(event, field('menuKey')?.data.toString(), field('id')?.data.toString())
  const info = {
    studentName: student.obj_json?.objProfile?.FullName || student.obj_json?.FullName || '',
    current: student.obj_json?.objEng || {},
  }

  const upload = field('file')
  let x
  let fileName
  if (upload) {
    if (upload.data.length > CERT_MAX_BYTES) throw createError({ statusCode: 400, statusMessage: 'FILE_TOO_LARGE' })
    if (upload.data.subarray(0, 5).toString() !== '%PDF-') throwInvalid('Please choose a PDF file.')
    fileName = upload.filename || 'certificate.pdf'
    x = await readCertificate(upload.data)
  } else {
    const source = await findDriveCertificate(event, student)
    if (!source.fileName) return { ...info, found: false, reason: source.reason }
    fileName = source.fileName
    // Đọc ảnh xem trước cho nhanh; thiếu thông tin chính (vd chứng chỉ nằm ở trang 2) thì đọc lại file gốc
    if (source.preview) x = await readCertificate(source.preview.buffer, source.preview.mimeType).catch(() => null)
    if (!isComplete(x)) x = await readCertificate(await source.load())
  }

  if (!x?.is_english_certificate) return { ...info, found: true, fileName, isCertificate: false }
  return {
    ...info,
    found: true,
    fileName,
    isCertificate: true,
    certificateName: [x.family_name, x.given_name].filter(Boolean).join(' '),
    eng: toEngFields(x),
  }
})
