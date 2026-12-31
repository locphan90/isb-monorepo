<template>
  <!-- TẠM (demo dữ liệu cũ EAP): xóa trang này khi không cần nữa -->
  <div class="pa-4">
    <v-btn color="primary" class="text-none" :loading="busy" @click="input.click()">Import</v-btn>
    <input ref="input" type="file" accept=".xlsx" hidden @change="onFile" />

    <div v-if="result" class="mt-4">
      <p v-if="again.length" class="text-warning">
        {{ again.length }} class(es) were already imported. Their grades have been updated.
      </p>
      <p>
        {{ result.classes.length }} class(es): {{ sum('created') }} grades added, {{ sum('updated') }} updated,
        {{ result.skipped.length }} rows skipped.
      </p>
      <ul class="ml-5">
        <li v-for="c in result.classes" :key="c.courseName">
          {{ c.courseName }}: {{ c.created }} added, {{ c.updated }} updated<template v-if="c.alreadyImported"> (already imported)</template>
        </li>
      </ul>
      <template v-if="skippedGroups.length">
        <p class="mt-3">Skipped:</p>
        <ul class="ml-5">
          <li v-for="g in skippedGroups" :key="g.text">{{ g.text }} {{ g.count }} row(s), e.g. {{ g.sample }}</li>
        </ul>
      </template>
      <p v-if="result.warnings.length" class="mt-3 text-warning">
        {{ result.warnings.length }} score(s) are higher than the maximum in the header (saved as in the file), e.g.
        {{ result.warnings[0].sheet }} row {{ result.warnings[0].row }}, column {{ result.warnings[0].column }}, intake {{ result.warnings[0].intake }}.
      </p>
      <p v-if="result.notInStudentList.length" class="mt-3">
        {{ result.notInStudentList.length }} student ID(s) were imported but are not in the student list:
        {{ result.notInStudentList.slice(0, 30).join(', ') }}<template v-if="result.notInStudentList.length > 30">, ...</template>
      </p>
    </div>
  </div>
</template>

<script setup>
import { importEapGradeFile } from '~/data/repositories/eapGradeRepository'

definePageMeta({ title: 'Admission - Import Grade' })

const ERRORS = {
  FILE_UNREADABLE: 'Cannot read this file.',
  FILE_FORMAT_INVALID: 'This is not an EAP Score reports file.',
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

const again = computed(() => (result.value?.classes || []).filter((c) => c.alreadyImported))
const sum = (key) => (result.value?.classes || []).reduce((n, c) => n + c[key], 0)
// Gộp dòng bị bỏ theo sheet + lý do (file cũ có thể bỏ hàng trăm dòng)
const skippedGroups = computed(() => {
  const groups = new Map()
  for (const s of result.value?.skipped || []) {
    const text = `${s.sheet}: ${s.reason}`
    const g = groups.get(text) || { text, count: 0, sample: s.row ? `row ${s.row} (${s.mssv})` : s.mssv || s.sheet }
    g.count++
    groups.set(text, g)
  }
  return [...groups.values()]
})

async function onFile(e) {
  const file = e.target.files?.[0]
  e.target.value = '' // chọn lại cùng file vẫn chạy
  if (!file) return
  busy.value = true
  result.value = null
  try {
    result.value = await importEapGradeFile(file)
    const done = !!result.value.classes.length
    snackbar.trigger({
      message: !done ? 'No grades were imported.' : again.value.length ? 'Already imported before. Grades updated.' : 'Grades imported.',
      color: !done || again.value.length ? 'warning' : 'success',
    })
  } catch (err) {
    const code = err?.data?.statusMessage || err?.statusMessage
    if (code?.startsWith('SHEET_FORMAT_INVALID_')) {
      snackbar.trigger({ message: `Sheet ${code.slice(21)} does not match the expected columns.`, color: 'error' })
      return
    }
    snackbar.trigger({ message: ERRORS[code] || code || 'Import failed.', color: 'error' })
  } finally {
    busy.value = false
  }
}
</script>
