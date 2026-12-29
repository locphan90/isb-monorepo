// Action "Change Status": status được chọn theo từng domain. Chỉ khai báo + hàm thuần; dùng ở cả trình duyệt lẫn server.
// Đổi / thêm status: sửa danh sách của domain ở đây (value theo dạng '<số nhóm>-<CHỮ>' ở studentStatus.js).
//   keepFee: true    -> hỏi thêm Keep Fee (yes / no)
//   toRequired: true -> bắt buộc nhập To date
// Lịch sử lưu ở obj_json.StatusHistory (mảng, mới nhất nằm cuối).

import { statusGroup, STATUS_GROUP } from './studentStatus.js'

const DEFAULT_OPTIONS = [
  { value: '3-DROP', label: 'DROP' },
  { value: '1-ONSHORE', label: 'ONSHORE' },
  { value: '1-ONBOARD', label: 'ONBOARD', keepFee: true },
  { value: '2-DEFER', label: 'DEFER', toRequired: true },
]

export const STATUS_CHANGE_OPTIONS = {
  MBA: DEFAULT_OPTIONS,
  EAP: DEFAULT_OPTIONS,
}

export const REASON_MAX = 1000

// Chỉ đổi status cho sinh viên đang học (mọi status 1-*) hoặc bảo lưu; status khác chỉ xem lịch sử
export const canChangeStatus = (status) =>
  [STATUS_GROUP.CURRENT, STATUS_GROUP.DEFER].includes(statusGroup(status))

export const getStatusChangeOptions = (domain) =>
  STATUS_CHANGE_OPTIONS[String(domain ?? '').trim().toUpperCase()] ?? []

const isDate = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s)) && new Date(s).toISOString().startsWith(s)

// input = { requestDate, newStatus, fromDate, toDate, reason, keepFee } -> { status, entry } | { error }
export const buildStatusChange = (input, domain) => {
  const str = (v) => String(v ?? '').trim()
  const option = getStatusChangeOptions(domain).find((o) => o.value === input?.newStatus)
  if (!option) return { error: 'Please choose a new status.' }
  const requestDate = str(input.requestDate)
  const fromDate = str(input.fromDate)
  const toDate = str(input.toDate)
  const reason = str(input.reason)
  if (!isDate(requestDate)) return { error: 'Please enter the request date.' }
  if (!isDate(fromDate)) return { error: 'Please enter the From date.' }
  if (option.toRequired && !toDate) return { error: `Please enter the To date for ${option.label}.` }
  if (toDate && !isDate(toDate)) return { error: 'The To date is not valid.' }
  if (toDate && toDate < fromDate) return { error: 'The To date must not be before the From date.' }
  if (!reason) return { error: 'Please enter the reason.' }
  if (reason.length > REASON_MAX) return { error: `The reason is too long (max ${REASON_MAX} characters).` }
  if (option.keepFee && typeof input.keepFee !== 'boolean') return { error: 'Please choose Keep Fee (yes / no).' }

  return {
    status: option.value,
    entry: {
      RequestDate: requestDate,
      NewStatus: option.value,
      FromDate: fromDate,
      ToDate: toDate,
      Reason: reason,
      ...(option.keepFee ? { KeepFee: input.keepFee } : {}),
    },
  }
}
