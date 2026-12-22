<!--
  Hộp thoại của nút Print (Student Advisor): liệt kê các mẫu (data/schemas/advisorPrintSchema.js), bấm mẫu nào tải PDF mẫu đó.
  Nếu dữ liệu có vấn đề (thiếu thông tin, không gộp được điểm...) thì hiện cảnh báo trước, người dùng chọn có tải hay không.
-->
<template>
  <v-dialog :model-value="modelValue" max-width="640" scrollable @update:model-value="$emit('update:modelValue', $event)">
    <v-card v-if="student">
      <v-card-title>Print</v-card-title>
      <v-card-text>
        <p class="student-name">{{ student.obj_json?.objProfile?.FullName }} — {{ student.mssv }}</p>

        <div v-for="d in PRINT_DOCUMENTS" :key="d.key" class="doc">
          <div class="doc-row">
            <div>
              <div class="doc-name">{{ d.key }}</div>
              <div class="doc-desc">{{ d.description }}</div>
            </div>
            <v-btn size="small" variant="tonal" :loading="busy === d.key" :disabled="!!busy" @click="print(d)">Download PDF</v-btn>
          </div>
          <div v-if="pending?.key === d.key" class="doc-warning">
            <ul>
              <li v-for="(w, i) in pending.warnings" :key="i">{{ w }}</li>
            </ul>
            <v-btn size="small" color="warning" @click="confirmDownload">Download anyway</v-btn>
            <v-btn size="small" variant="text" @click="pending = null">Cancel</v-btn>
          </div>
        </div>
      </v-card-text>
      <v-card-actions>
        <v-spacer />
        <v-btn @click="$emit('update:modelValue', false)">Close</v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>

<script setup>
import { PRINT_DOCUMENTS } from '~/data/schemas/advisorPrintSchema.js'
import { fetchPrintDocument } from '~/data/repositories/advisorPrintRepository.js'
import { downloadAdvisorPdf } from '~/utils/advisorPdf.js'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  student: { type: Object, default: null },
  menuKey: { type: String, required: true },
})
defineEmits(['update:modelValue'])

const snackbar = useSnackbarStore()
const busy = ref('')
const pending = ref(null) // { key, model, fileName, warnings }: mẫu đang chờ xác nhận

// Đổi sinh viên / mở lại thì bỏ kết quả cũ
watch(() => [props.modelValue, props.student?.mssv], () => { pending.value = null })

const fail = (e) => snackbar.trigger({ message: e.message || 'Failed to create the PDF.', color: 'error' })

async function print(d) {
  const mssv = props.student.mssv
  busy.value = d.key
  pending.value = null
  try {
    const result = await fetchPrintDocument(props.menuKey, mssv, d.key)
    if (!props.modelValue || props.student?.mssv !== mssv) return // đã đóng hoặc đổi sinh viên
    if (result.warnings.length) pending.value = { key: d.key, ...result }
    else await downloadAdvisorPdf(result.model, result.fileName)
  } catch (e) {
    fail(e)
  } finally {
    busy.value = ''
  }
}

async function confirmDownload() {
  const { model, fileName } = pending.value
  try {
    await downloadAdvisorPdf(model, fileName)
    pending.value = null
  } catch (e) {
    fail(e)
  }
}
</script>

<style scoped>
.student-name { font-weight: 600; margin-bottom: 8px; }
.doc { border-bottom: 1px solid #e2e8f0; padding: 8px 0; }
.doc-row { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.doc-name { font-weight: 600; }
.doc-desc { font-size: 0.82rem; color: #64748b; }
.doc-warning { margin-top: 6px; padding: 8px 12px; background: #fffbeb; color: #92400e; border-radius: 6px; font-size: 0.85rem; }
.doc-warning ul { margin: 0 0 8px 16px; }
</style>
