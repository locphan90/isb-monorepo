<template>
  <div>
    <h2>Single-use or Manual Functions</h2>
    <v-row>
      <!-- File xuất từ bảng MBA_Lecturer (SQL cũ), cột: Lecturer, objLecturer, Contracts, Docs, GDoc, iStatus, BankAcct, TaxNo, PIT, BankName, IDNo... -->
      <label 
        class="upload-btn v-btn v-btn--variant-elevated v-theme--light text-none mr-2"
        :class="{ 'v-btn--disabled': ui.view2Show.isBusy }"
        :style="{ pointerEvents: ui.view2Show.isBusy ? 'none' : 'auto' }"
      >
        {{ ui.view2Show.isBusy ? 'Importing...' : 'Import Lecturer' }}
        
        <input
          type="file"
          :disabled="ui.view2Show.isBusy"
          accept=".xlsx,.csv"
          @change="onFileChange_ImportLecturer"
        />
      </label>

      <label
        class="upload-btn text-none mr-2"
        :style="{ pointerEvents: eapBusy ? 'none' : 'auto', opacity: eapBusy ? 0.6 : 1 }"
      >
        {{ eapBusy ? `Importing... ${eapProgress}` : 'Import EAP Student' }}
        <input type="file" :disabled="eapBusy" accept=".xlsx" @change="onFileChange_ImportEap" />
      </label>

      <label
        class="upload-btn text-none mr-2"
        :style="{ pointerEvents: eapLecBusy ? 'none' : 'auto', opacity: eapLecBusy ? 0.6 : 1 }"
      >
        {{ eapLecBusy ? 'Importing...' : 'Import EAP Lecturer' }}
        <input type="file" :disabled="eapLecBusy" accept=".xlsx" @change="onFileChange_ImportEapLecturer" />
      </label>

      <!-- File tbl_student của hệ thống cũ. Chọn file -> xem trước -> Confirm import mới ghi -->
      <label class="upload-btn text-none mr-2" :style="{ pointerEvents: mbaBusy ? 'none' : 'auto', opacity: mbaBusy ? 0.6 : 1 }">
        {{ mbaBusy ? 'Working...' : 'Import MBA Student' }}
        <input type="file" :disabled="mbaBusy" accept=".xlsx" @change="onFileChange_ImportMba" />
      </label>
    </v-row>

    <div v-if="mbaResult" class="mt-4">
      <p>
        {{ mbaResult.applied ? 'MBA students imported:' : 'Preview (nothing saved yet):' }}
        {{ mbaResult.created }} new, {{ mbaResult.updated }} updated, {{ mbaResult.unchanged }} unchanged,
        {{ mbaResult.removed }} test records marked deleted, {{ mbaResult.testIgnored }} test rows ignored,
        {{ mbaResult.skipped.length }} skipped. {{ mbaResult.rows }} rows in the file.
      </p>
      <template v-if="Object.keys(mbaResult.statusChanges).length">
        <p class="mt-2">Status changes:</p>
        <ul class="import-skipped import-scroll">
          <li v-for="(count, change) in mbaResult.statusChanges" :key="change">{{ change }}: {{ count }}</li>
        </ul>
      </template>
      <ul v-if="mbaResult.skipped.length" class="import-skipped import-scroll">
        <li v-for="(s, i) in mbaResult.skipped" :key="i">{{ s.mssv }}: {{ s.reason }}</li>
      </ul>
      <v-btn v-if="!mbaResult.applied" class="mt-2 mr-2" color="primary" :loading="mbaBusy" @click="runImportMba(true)">Confirm import</v-btn>
      <v-btn v-if="!mbaResult.applied" class="mt-2" variant="text" :disabled="mbaBusy" @click="mbaResult = null">Cancel</v-btn>
    </div>

    <div v-if="eapLecResult" class="mt-4">
      <p>
        EAP lecturers: {{ eapLecResult.created }} created, {{ eapLecResult.updated }} updated, {{ eapLecResult.unchanged }} unchanged,
        {{ eapLecResult.skipped.length }} skipped, {{ eapLecResult.total }} rows in the file.
        <template v-if="eapLecResult.placeholders">{{ eapLecResult.placeholders }} new lecturers have a placeholder email.</template>
      </p>
      <template v-for="list in [['Skipped', eapLecResult.skipped], ['Please check', eapLecResult.warnings]]" :key="list[0]">
        <template v-if="list[1].length">
          <p class="mt-2">{{ list[0] }}:</p>
          <ul class="import-skipped import-scroll">
            <li v-for="(s, i) in list[1]" :key="i">{{ s.sheet }}, row {{ s.row }} ({{ s.name }}): {{ s.reason }}</li>
          </ul>
        </template>
      </template>
    </div>

    <div v-if="eapResult" class="mt-4">
      <p>
        EAP students: {{ eapResult.created }} created, {{ eapResult.updated }} updated, {{ eapResult.unchanged }} unchanged,
        {{ eapResult.skipped.length }} skipped. {{ eapResult.rows }} rows in the file, {{ eapResult.merged }} repeated rows merged.
      </p>
      <p v-if="eapResult.error" class="text-error">
        Stopped after {{ eapResult.done }} of {{ eapResult.total }} students: {{ eapResult.error }}. Import the same file again to continue.
      </p>
      <ul v-if="eapResult.skipped.length" class="import-skipped import-scroll">
        <li v-for="(s, i) in eapResult.skipped" :key="i">
          <template v-if="s.row">Row {{ s.row }} </template>{{ s.mssv }}: {{ s.reason }}
        </li>
      </ul>
    </div>

    <div v-if="lecturerImportResult" class="mt-4">
      <p>
        Lecturers: {{ lecturerImportResult.created }} imported, {{ lecturerImportResult.updated }} updated (GDoc / Contracts / Docs),
        {{ lecturerImportResult.skipped.length }} skipped, {{ lecturerImportResult.total }} rows in the file.
      </p>
      <ul v-if="lecturerImportResult.skipped.length" class="import-skipped">
        <li v-for="s in lecturerImportResult.skipped" :key="s.row">
          Row {{ s.row }}<template v-if="s.name"> ({{ s.name }})</template>: {{ s.reason }}
        </li>
      </ul>
    </div>
  </div>
</template>

<script setup lang="ts">
definePageMeta({
  title: 'Test Page',
})

import { importMbaStudents } from '~/data/repositories/studentRepository'
//const { user } = useUserStore()
const { snackbar, ui, user } = useAppStores()

const { importLecturers, importEapLecturers } = useLecturerData()

// Import / cập nhật giảng viên EAP + GUP; chọn lại file đã sửa để cập nhật
const eapLecBusy = ref(false)
const eapLecResult = ref<any>(null)

const onFileChange_ImportEapLecturer = async (event: any) => {
  const file = event.target.files?.[0]
  event.target.value = ''
  if (!file) return

  eapLecBusy.value = true
  eapLecResult.value = null
  try {
    const r = await importEapLecturers(file)
    eapLecResult.value = r
    snackbar.trigger({
      message: `EAP lecturers: ${r.created} created, ${r.updated} updated, ${r.skipped.length} skipped.`,
      color: r.skipped.length ? 'warning' : 'success',
    })
  } catch (e: any) {
    snackbar.trigger({ message: e.message || 'Failed to import lecturers.', color: 'error' })
  } finally {
    eapLecBusy.value = false
  }
}
const lecturerImportResult = ref<any>(null)

// Import giảng viên từ file xuất của MBA_Lecturer; đã có (trùng email) thì bỏ qua, không ghi đè
const onFileChange_ImportLecturer = async (event: any) => {
  const file = event.target.files?.[0]
  event.target.value = '' // cho phép chọn lại cùng một file
  if (!file) return

  ui.view2Show.isBusy = true
  lecturerImportResult.value = null
  try {
    const result = await importLecturers(file)
    lecturerImportResult.value = result
    snackbar.trigger({
      message: `Imported ${result.created} lecturer(s), updated ${result.updated}, ${result.skipped.length} skipped.`,
      color: result.created + result.updated > 0 ? 'success' : 'warning',
    })
  } catch (e: any) {
    snackbar.trigger({ message: e.message || 'Failed to import lecturers.', color: 'error' })
  } finally {
    ui.view2Show.isBusy = false
  }
}

// Import / cập nhật sinh viên domain EAP từ Excel; chọn lại file đã sửa để cập nhật
const { importEapStudents } = useEapStudentImport()
const eapBusy = ref(false)
const eapProgress = ref('')
const eapResult = ref<any>(null)

const onFileChange_ImportEap = async (event: any) => {
  const file = event.target.files?.[0]
  event.target.value = ''
  if (!file) return

  eapBusy.value = true
  eapProgress.value = ''
  eapResult.value = null
  try {
    const result = await importEapStudents(file, (done: number, total: number) => { eapProgress.value = `${done}/${total}` })
    eapResult.value = result
    snackbar.trigger({
      message: result.error
        ? `Import stopped: ${result.error}`
        : `EAP import: ${result.created} created, ${result.updated} updated, ${result.skipped.length} skipped.`,
      color: result.error ? 'error' : result.skipped.length ? 'warning' : 'success',
    })
  } catch (e: any) {
    snackbar.trigger({ message: e.message || 'Failed to import students.', color: 'error' })
  } finally {
    eapBusy.value = false
  }
}

// Import lại sinh viên MBA: lần đầu chỉ xem trước, bấm Confirm import mới ghi
const mbaBusy = ref(false)
const mbaResult = ref<any>(null)
let mbaFile: File | null = null

const runImportMba = async (apply: boolean) => {
  if (!mbaFile) return
  mbaBusy.value = true
  try {
    mbaResult.value = await importMbaStudents(mbaFile, apply)
    if (apply) snackbar.trigger({ message: 'MBA students imported.', color: 'success' })
  } catch (e: any) {
    snackbar.trigger({ message: e.message || 'Failed to import students.', color: 'error' })
  } finally {
    mbaBusy.value = false
  }
}

const onFileChange_ImportMba = async (event: any) => {
  mbaFile = event.target.files?.[0] ?? null
  event.target.value = ''
  mbaResult.value = null
  await runImportMba(false)
}

const objUploadRqst = ref({
  folderID: user.domainInfo?.folderId.REG,
  results: [],
})

const onFileChange_TestUpload = async (event: any) => {
  const file = event.target.files?.[0]
  if (!file) return
 
  await Client_UploadToGoogleDrive(file, objUploadRqst.value.folderID, 'Test_by_' + (user.email ? user.email.split('@')[0] : 'unknown'))
  snackbar.trigger({message: `File "${file.name}" uploaded successfully!`, color: 'success'})  
  
}

</script>

<style scoped>
.upload-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  cursor: pointer;
  padding: 0 16px;
  height: 36px;
  border-radius: 4px;
  background-color: rgb(var(--v-theme-primary));
  color: white;
  box-shadow: var(--v-shadow-2);
}
.upload-btn input[type="file"] {
  display: none;
}
.import-skipped {
  margin: 4px 0 0 20px;
  font-size: 0.9rem;
}
.import-scroll {
  max-height: 300px;
  overflow-y: auto;
}
</style>
