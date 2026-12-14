// Chạy các action của Pre-Offer Manager (khai ở data/schemas/preOffer.js): mở Google Drive, Accept, On Board, Reject.
// (Action 'edit' do trang mở form Edit nên không xử lý ở đây.) Gọi run(action, row) rồi xử lý `onChanged` (tải lại danh sách khi status đổi).
import * as preOfferRepository from '~/data/repositories/preOfferRepository.js'

export function usePreOfferActions({ onChanged } = {}) {
  const snackbar = useSnackbarStore()
  const busy = ref(false)

  const fail = (e, fallback) => snackbar.trigger({ message: e?.message || fallback, color: 'error' })
  const nameOf = (row) => row.FullName || row.mssv

  // Đổi status: hỏi xác nhận rồi gọi server; trả về true nếu đã đổi
  const changeStatus = async (row, action, confirmText, doneText) => {
    if (!confirm(confirmText)) return
    await preOfferRepository.changePreOfferStatus(row.id, action)
    snackbar.trigger({ message: doneText, color: 'success' })
    onChanged?.()
  }

  const handlers = {
    // Mở tab trống ngay khi bấm (trình duyệt không chặn), có link Drive rồi mới chuyển tab sang đó
    async drive(row) {
      const tab = window.open('', '_blank')
      try {
        const { folderUrl } = await preOfferRepository.getPreOfferDriveLink(row.id)
        if (tab) tab.location.href = folderUrl
        else window.open(folderUrl, '_blank')
      } catch (e) {
        tab?.close()
        throw e
      }
    },
    accept: (row) => changeStatus(row, 'accept', `Accept ${nameOf(row)} (${row.mssv})?`, 'Accepted.'),
    onBoard: (row) => changeStatus(row, 'on_board', `Set ${nameOf(row)} (${row.mssv}) to On Board?`, 'Status is now On Board.'),
    reject: (row) => changeStatus(row, 'reject', `Reject ${nameOf(row)} (${row.mssv})?`, 'Rejected.'),
  }

  // action = phần tử của preOfferActions
  async function run(action, row) {
    const handler = handlers[action.run]
    if (!handler || busy.value) return
    busy.value = true
    try {
      await handler(row)
    } catch (e) {
      fail(e, `Failed: ${action.label}.`)
    } finally {
      busy.value = false
    }
  }

  return { run, busy }
}
