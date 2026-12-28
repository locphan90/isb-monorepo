<template>
  <!-- TẠM (demo dữ liệu cũ EAP): xóa trang này khi không cần nữa -->
  <div class="pa-4">
    <v-btn color="primary" class="text-none" :loading="busy" @click="input.click()">Import</v-btn>
    <input ref="input" type="file" accept=".xlsx" hidden @change="onFile" />

    <div v-if="result" class="mt-4">
      <p v-if="result.alreadyImported" class="text-warning">
        Class {{ result.courseName }} was already imported. The grades have been updated.
      </p>
      <p>
        {{ result.courseName }}: {{ result.created }} added, {{ result.updated }} updated,
        {{ result.skipped.length }} skipped, {{ result.total }} rows in the file.
      </p>
      <ul v-if="result.skipped.length" class="ml-5">
        <li v-for="(s, i) in result.skipped" :key="i"><template v-if="s.row">Row {{ s.row }} </template>{{ s.mssv }}: {{ s.reason }}</li>
      </ul>
      <p v-if="result.notInStudentList.length" class="mt-2">
        Imported, but not found in the student list: {{ result.notInStudentList.join(', ') }}
      </p>
    </div>
  </div>
</template>

<script setup>
import { importEapGradeFile } from '~/data/repositories/eapGradeRepository'

definePageMeta({ title: 'Admission - Import Grade' })

const ERRORS = {
  FILE_UNREADABLE: 'Cannot read this file.',
  FILE_FORMAT_INVALID: 'This is not an EAP Score Report file.',
  FILE_TYPE_INVALID: 'Please choose an .xlsx file.',
  FILE_TOO_LARGE: 'The file is larger than 2 MB.',
  FILE_NO_ROWS: 'No student scores found in this file.',
  FILE_TOO_MANY_ROWS: 'The file has too many rows.',
  COURSE_LOCKED: 'Grades of this class are locked.',
  DOMAIN_NOT_ALLOWED: 'You do not have access to the EAP domain.',
  FORBIDDEN: 'You do not have permission to import grades.',
}

const snackbar = useSnackbarStore()
const input = ref(null)
const busy = ref(false)
const result = ref(null)

async function onFile(e) {
  const file = e.target.files?.[0]
  e.target.value = '' // chọn lại cùng file vẫn chạy
  if (!file) return
  busy.value = true
  result.value = null
  try {
    result.value = await importEapGradeFile(file)
    const again = result.value.alreadyImported
    snackbar.trigger({
      message: again ? 'Already imported before. Grades updated.' : 'Grades imported.',
      color: again ? 'warning' : 'success',
    })
  } catch (err) {
    const code = err?.data?.statusMessage || err?.statusMessage
    snackbar.trigger({ message: ERRORS[code] || code || 'Import failed.', color: 'error' })
  } finally {
    busy.value = false
  }
}
</script>
