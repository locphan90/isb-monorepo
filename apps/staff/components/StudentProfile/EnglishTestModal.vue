<!-- Update English Test: đọc chứng chỉ (Drive hoặc file chọn từ máy), so tên, cập nhật objEng -->
<template>
  <v-dialog :model-value="modelValue" max-width="640" scrollable @update:model-value="close">
    <v-card>
      <v-card-title>Update English Test</v-card-title>
      <v-card-text class="native-fields">
        <p class="mb-2">{{ student?.obj_json?.objProfile?.FullName }} — {{ student?.mssv }}</p>
        <template v-if="loading"><v-progress-linear indeterminate /><p class="mt-2">Reading the certificate…</p></template>

        <v-alert v-else-if="message" type="warning" variant="tonal" class="mb-3">{{ message }}</v-alert>

        <template v-if="!loading && result?.isCertificate">
          <p class="mb-1">File: {{ result.fileName }}</p>
          <v-alert :type="matches ? 'success' : 'error'" variant="tonal" class="mb-3">
            Name on certificate: <strong>{{ result.certificateName || '—' }}</strong><br>
            Name in student record: <strong>{{ result.studentName || '—' }}</strong>
          </v-alert>
          <v-row dense>
            <v-col v-for="f in FIELDS" :key="f.key" :cols="f.cols">
              <v-select v-if="f.key === 'EnglishTest'" v-model="eng[f.key]" readonly :items="ENGLISH_TEST_OPTIONS" :label="f.label" :hint="old(f.key)" persistent-hint />
              <v-text-field v-else v-model="eng[f.key]" readonly :type="f.type || 'text'" :label="f.label" :hint="old(f.key)" persistent-hint />
            </v-col>
          </v-row>
        </template>

        <v-file-input v-if="!loading && result" accept="application/pdf" label="Choose another PDF file" class="mt-3" :error-messages="fileError" @update:model-value="pick" />
      </v-card-text>
      <v-card-actions>
        <v-spacer />
        <v-btn variant="text" @click="close">Close</v-btn>
        <v-btn v-if="result?.isCertificate" :loading="saving" :disabled="loading" @click="submit">Update IELTS</v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>

  <v-dialog v-model="confirmOpen" max-width="440">
    <v-card>
      <v-card-title>Names do not match</v-card-title>
      <v-card-text>Certificate: <strong>{{ result?.certificateName || '—' }}</strong><br>Student: <strong>{{ result?.studentName || '—' }}</strong><br>Update anyway?</v-card-text>
      <v-card-actions>
        <v-spacer />
        <v-btn variant="text" @click="confirmOpen = false">Cancel</v-btn>
        <v-btn color="error" @click="save">Update anyway</v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>

<script setup>
// data/ không được Nuxt tự quét nên phải import tay
import { ENGLISH_TEST_OPTIONS } from '~/data/schemas/applicationForm'
import { sameName, validateEng } from '~/data/transformers/englishTest'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  student: { type: Object, default: null },
  menuKey: { type: String, required: true },
})
const emit = defineEmits(['update:modelValue', 'saved'])
const snackbar = useSnackbarStore()

const FIELDS = [
  { key: 'EnglishTest', label: 'English Test', cols: 6 },
  { key: 'EnglishLevel', label: 'Test Score', cols: 6 },
  { key: 'EngTestDate', label: 'Test Date', cols: 6, type: 'date' },
  { key: 'TRFNo', label: 'TRF No', cols: 6 },
  ...['L', 'R', 'W', 'S'].map((b) => ({ key: `SubBand${b}`, label: b, cols: 3, type: 'number' })),
]
const ERRORS = {
  FILE_TOO_LARGE: 'The file is too large (max 4.4 MB).',
  DRIVE_ERROR: 'Could not download the file from Google Drive. Please try again.',
  READ_FAILED: 'Could not read this file. Please try again.',
  SERVER_CONFIG_ERROR: 'The server is missing its Google configuration.',
  FORBIDDEN: 'You do not have permission to do this.',
}
const errorText = (e) => ERRORS[e?.data?.statusMessage] || e?.data?.statusMessage || 'Something went wrong. Please try again.'

const loading = ref(false)
const saving = ref(false)
const result = ref(null)
const eng = ref({})
const message = ref('')
const fileError = ref('')
const NOT_FOUND = {
  NO_FOLDER: 'This student has no Google Drive folder (GDoc is empty).',
  NOT_FOUND: 'No "English Certificate" PDF in this student\'s Google Drive folder.',
  DRIVE_ERROR: 'Could not open this student\'s Google Drive folder (check that it is shared with the service account).',
}
const confirmOpen = ref(false)
const matches = computed(() => sameName(result.value?.certificateName, result.value?.studentName))
const old = (key) => `Current: ${result.value?.current?.[key] ?? '—'}`

let run = 0
async function read(file) {
  const mine = ++run
  const body = new FormData()
  body.append('menuKey', props.menuKey)
  body.append('id', String(props.student.id))
  if (file) body.append('file', file)
  loading.value = true
  message.value = ''
  try {
    const res = await $fetch('/api/student-advisor/english-read', { method: 'POST', body })
    if (mine !== run) return
    result.value = res
    eng.value = { ...res.eng }
    if (!res.found) message.value = `${NOT_FOUND[res.reason] || NOT_FOUND.NOT_FOUND} Please choose a PDF file.`
    else if (!res.isCertificate) message.value = `${res.fileName} is not an English certificate. Please choose another file.`
  } catch (e) {
    if (mine !== run) return
    result.value = { found: false }
    message.value = errorText(e)
  } finally {
    if (mine === run) loading.value = false
  }
}

const pick = (value) => {
  const file = Array.isArray(value) ? value[0] : value
  fileError.value = ''
  if (!file) return
  // Báo ngay dưới ô chọn file, kèm dung lượng
  if (file.size > 4_400_000) { fileError.value = `${file.name}: ${(file.size / 1e6).toFixed(1)} MB. ${ERRORS.FILE_TOO_LARGE}`; return }
  read(file)
}

watch(() => props.modelValue, (open) => {
  run++
  fileError.value = ''
  result.value = null
  confirmOpen.value = false
  if (open && props.student) read()
}, { immediate: true })

const close = () => emit('update:modelValue', false)

function submit() {
  const err = validateEng(eng.value)
  if (err) return snackbar.trigger({ message: err, color: 'error' })
  if (!matches.value) confirmOpen.value = true
  else save()
}

async function save() {
  confirmOpen.value = false
  saving.value = true
  try {
    await $fetch('/api/student-advisor/english-save', { method: 'POST', body: { menuKey: props.menuKey, id: props.student.id, eng: eng.value } })
    snackbar.trigger({ message: 'English test updated.', color: 'success' })
    emit('saved')
    close()
  } catch (e) {
    snackbar.trigger({ message: errorText(e), color: 'error' })
  } finally {
    saving.value = false
  }
}
</script>
