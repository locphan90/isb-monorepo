// Trang Grades: điểm của chính sinh viên đang đăng nhập (đọc từ tbl_grade ở server, MSSV lấy từ session).
import { studentSelfRepository as repo } from '~/data/repositories/studentSelfRepository'
import { enrollmentErrorMessage } from '~/data/transformers/studentScheduleTransformer'
import { isUnauthorized } from '#core/data/transformers/studentSelfEdit'

export const useStudentGrades = () => {
  const snackbar = useSnackbarStore()
  const { clear } = useUserSession()

  const loading = ref(false)
  const loaded = ref(false)
  const student = ref(null) // { mssv, fullName }
  const grades = ref([])

  const load = async () => {
    loading.value = true
    try {
      const res = await repo.getGrades()
      student.value = res.student ?? null
      grades.value = res.grades ?? []
      loaded.value = true
    } catch (e) {
      if (isUnauthorized(e)) {
        await clear()
        await navigateTo('/login')
        return
      }
      snackbar.trigger({ message: enrollmentErrorMessage(e), color: 'error' })
    } finally {
      loading.value = false
    }
  }

  return { loading, loaded, student, grades, load }
}
