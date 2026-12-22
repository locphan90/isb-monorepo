// Lớp mỏng gọi repository + transformer; lỗi được đổi thành Error có câu thông báo để page hiện snackbar
import { lecturerRepository as repo } from '~/data/repositories/lecturerRepository'
import {
  toLecturerOptions, toLecturerGridRow, fromLecturerRow, validateLecturerForm, toLecturerPayload, lecturerErrorMessage
} from '~/data/transformers/lecturerTransformer'

export const useLecturerData = () => {
  const wrap = async (fn) => {
    try {
      return await fn()
    } catch (e) {
      throw new Error(lecturerErrorMessage(e))
    }
  }

  async function fetchLecturers(domain) {
    if (!domain) return []
    return toLecturerOptions(await wrap(() => repo.list(domain)))
  }

  async function fetchLecturer(id) {
    return fromLecturerRow(await wrap(() => repo.get(id)))
  }

  // editingId = null -> thêm mới, có giá trị -> cập nhật. Người thao tác lấy từ session ở server.
  async function saveLecturer(form, editingId) {
    const err = validateLecturerForm(form)
    if (err) throw new Error(err)
    return await wrap(() => repo.save({ ...toLecturerPayload(form), ...(editingId ? { id: editingId } : {}) }))
  }

  // Lưới Lecturer Profile (Active + Retired); server kiểm tra quyền menu Lecturer Profile
  async function fetchLecturerGrid() {
    return (await wrap(() => repo.listProfiles())).map(toLecturerGridRow)
  }

  // action: 'retire' | 'activate' | 'delete' (chỉ đổi trạng thái)
  async function changeLecturerStatus(id, action) {
    return await wrap(() => repo.setStatus(id, action))
  }

  // Import từ file xuất của MBA_Lecturer; server kiểm tra quyền menu Lecturer Profile
  async function importLecturers(file) {
    return await wrap(() => repo.importFile(file))
  }

  return { fetchLecturers, fetchLecturer, saveLecturer, importLecturers, fetchLecturerGrid, changeLecturerStatus }
}
