// Lấy dữ liệu mẫu in của Student Advisor qua server (/api/student-advisor/print).
const MESSAGES = {
  PROFILE_GROUP_HIDDEN: 'This menu may not view General Profile. Enable it in System > Student Data Display.',
  STUDENT_NOT_FOUND: 'Student not found in the selected domain. Please reload.',
  FORBIDDEN: 'You do not have permission to print documents.',
}

// -> { fileName, model, warnings }
export async function fetchPrintDocument(menuKey, mssv, doc) {
  try {
    return await $fetch('/api/student-advisor/print', { query: { menuKey, mssv, doc } })
  } catch (e) {
    const code = Object.keys(MESSAGES).find((c) => String(e?.data?.statusMessage || '').includes(c))
    throw new Error(code ? MESSAGES[code] : 'Failed to prepare the document. Please try again.')
  }
}
