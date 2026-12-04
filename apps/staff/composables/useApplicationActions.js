// Chạy các action của hồ sơ application (khai `run` ở data/schemas/studentActions.js): mở Drive, tải Excel, Reject, Back to Prospect.
// Dùng chung cho danh sách và trang chi tiết: gọi run(action, student) rồi xử lý `onChanged` (tải lại dữ liệu khi status đổi).
import * as studentRepository from '~/data/repositories/studentRepository.js'

const saveBlob = (blob, fileName) => {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = fileName
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function useApplicationActions({ onChanged } = {}) {
  const snackbar = useSnackbarStore()
  const busy = ref(false)

  const fail = (e, fallback) => snackbar.trigger({ message: e?.message || fallback, color: 'error' })

  const handlers = {
    // Mở tab trống ngay khi bấm (trình duyệt không chặn), có link Drive rồi mới chuyển tab sang đó
    async drive(student) {
      const tab = window.open('', '_blank')
      try {
        const { folderUrl } = await studentRepository.getApplicationFolder(student.id)
        if (tab) tab.location.href = folderUrl
        else window.open(folderUrl, '_blank')
      } catch (e) {
        tab?.close()
        throw e
      }
    },
    async feedback(student) {
      const { blob, fileName } = await studentRepository.downloadApplicationFile('feedback', student.id)
      saveBlob(blob, fileName)
    },
    async offer(student) {
      const { blob, fileName } = await studentRepository.downloadApplicationFile('offer', student.id)
      saveBlob(blob, fileName)
      onChanged?.() // in Offer có thể chuyển Prospect -> Offered
    },
    async reject(student) {
      const name = student.obj_json?.objProfile?.FullName || student.mssv
      if (!confirm(`Reject the application of ${name} (${student.mssv})?`)) return
      await studentRepository.changeApplicationStatus(student.id, 'reject')
      snackbar.trigger({ message: 'Application rejected.', color: 'success' })
      onChanged?.()
    },
    async backToProspect(student) {
      await studentRepository.changeApplicationStatus(student.id, 'back_to_prospect')
      snackbar.trigger({ message: 'Application is back to Prospect.', color: 'success' })
      onChanged?.()
    },
  }

  // action = phần tử của studentActionDefs có `run`
  async function run(action, student) {
    const handler = handlers[action.run]
    if (!handler || busy.value) return
    busy.value = true
    try {
      await handler(student)
    } catch (e) {
      fail(e, `Failed: ${action.label}.`)
    } finally {
      busy.value = false
    }
  }

  return { run, busy }
}
