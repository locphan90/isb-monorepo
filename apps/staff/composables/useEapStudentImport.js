// Lớp mỏng: đọc file -> chuẩn hóa -> gửi từng lô. Chạy lại cùng file nhiều lần được.
import { eapStudentImportRepository as repo } from '~/data/repositories/eapStudentImportRepository'
import { buildEapStudents } from '~/data/transformers/eapStudentImport'
import { EAP_IMPORT_BATCH } from '~/data/schemas/eapStudentImport'
import { todayVN } from '../../../packages/core/data/transformers/scheduleDates'

export const useEapStudentImport = () => {
  async function importEapStudents(file, onProgress = () => {}) {
    const rows = await repo.readFile(file)
    const { students, skipped, merged } = buildEapStudents(rows, todayVN())
    const result = { rows: rows.length, merged, created: 0, updated: 0, unchanged: 0, done: 0, total: students.length, skipped, error: '' }

    for (let i = 0; i < students.length; i += EAP_IMPORT_BATCH) {
      const batch = students.slice(i, i + EAP_IMPORT_BATCH)
      try {
        const r = await repo.importBatch(batch)
        result.created += r.created
        result.updated += r.updated
        result.unchanged += r.unchanged
        result.skipped.push(...r.skipped)
      } catch (e) {
        // Các lô trước đã lưu; import lại cùng file sẽ làm tiếp, không tạo trùng
        result.error = e?.data?.statusMessage || e?.statusMessage || e?.message || 'Request failed.'
        break
      }
      result.done += batch.length
      onProgress(result.done, result.total)
    }
    return result
  }

  return { importEapStudents }
}
