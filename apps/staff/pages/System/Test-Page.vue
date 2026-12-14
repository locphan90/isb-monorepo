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
    </v-row>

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

//const { user } = useUserStore()
const { snackbar, ui, user } = useAppStores()

const { importLecturers } = useLecturerData()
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
</style>
