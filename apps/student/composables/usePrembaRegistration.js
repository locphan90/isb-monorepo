// Composable mỏng cho trang đăng ký PRE-MBA: giữ state + gọi repository, logic thuần nằm ở transformer dùng chung (packages/core).
import { prembaRegistrationRepository as repo } from '~/data/repositories/prembaRegistrationRepository'
import {
  applicantToForm, emptyApplicantForm, validateApplicantForm, formToApplicantPayload,
} from '#core/data/transformers/prembaApplicant'

export const usePrembaRegistration = () => {
  const snackbar = useSnackbarStore()
  const { clear } = useUserSession()
  const notify = (message, color = 'success') => snackbar.trigger({ message, color })

  const loading = ref(false)
  const saving = ref(false)
  const loaded = ref(false)
  const notInvited = ref(false)
  const mssv = ref(null) // PreID (PRE_XXXXXX) sau khi nộp lần đầu
  const locked = ref(false) // staff đã xử lý hồ sơ: chỉ xem
  const form = reactive(emptyApplicantForm())
  const errors = ref({})
  const original = ref('') // form lúc tải / lưu xong, để biết có thay đổi hay chưa

  const registered = computed(() => !!mssv.value)
  const dirty = computed(() => JSON.stringify(form) !== original.value)

  const signOut = async () => {
    await clear()
    await navigateTo('/login')
  }

  const applyForm = (profile) => {
    Object.assign(form, applicantToForm(profile))
    original.value = JSON.stringify(form)
  }

  const load = async () => {
    loading.value = true
    try {
      const reg = await repo.getMyRegistration()
      mssv.value = reg.mssv ?? null
      locked.value = reg.locked === true
      applyForm(reg.profile)
      errors.value = {}
      notInvited.value = false
    } catch (e) {
      if (e.code === 'PREMBA_NOT_INVITED') notInvited.value = true
      else if (e.status === 401 || e.code === 'FORBIDDEN') return signOut()
      else notify(e.message, 'error')
    } finally {
      loading.value = false
      loaded.value = true
    }
  }

  const submit = async () => {
    errors.value = validateApplicantForm(form)
    if (Object.keys(errors.value).length) return false

    saving.value = true
    try {
      const wasRegistered = registered.value
      await repo.submit(formToApplicantPayload(form))
      notify(wasRegistered ? 'Your information has been updated.' : 'Your registration has been submitted.')
      await load()
      return true
    } catch (e) {
      if (e.status === 401) {
        await signOut()
        return false
      }
      notify(e.message, 'error')
      if (e.code === 'PREMBA_LOCKED') await load() // hồ sơ vừa bị staff xử lý: tải lại để form chuyển sang chỉ xem
      return false
    } finally {
      saving.value = false
    }
  }

  return { loading, saving, loaded, notInvited, mssv, locked, registered, form, errors, dirty, load, submit, signOut }
}
