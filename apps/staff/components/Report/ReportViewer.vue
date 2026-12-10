<!--
  components/Report/ReportViewer.vue

  Khung xem báo cáo dùng chung (toàn màn hình): xem trực tiếp trên web, sửa các ô đầu/cuối báo cáo rồi xuất PDF.
  Dữ liệu do server chạy theo MÃ báo cáo (server/utils/reports); component này không gửi SQL.

  Cách dùng:
    <ReportViewer v-model="open" report-key="course-students" :params="{ course_id: 12 }" />

  - report-key: mã báo cáo đã khai ở server/utils/reports/index.js
  - params    : tham số của báo cáo (đúng tên khai trong `params` của báo cáo)
  - title     : tiêu đề khung (tùy chọn; mặc định là tên báo cáo)
  Giá trị mặc định của 7 ô đầu và 3+3 ô cuối lấy từ `layout` của báo cáo; sửa ở đây chỉ áp dụng cho lần xem/xuất này.
-->
<template>
  <v-dialog :model-value="modelValue" fullscreen scrollable @update:model-value="$emit('update:modelValue', $event)">
    <v-card class="native-fields rv">
      <v-toolbar density="compact" flat>
        <v-toolbar-title>{{ title || result?.report?.title || 'Report' }}</v-toolbar-title>
        <v-spacer />
        <v-btn variant="text" :disabled="!result || exporting" @click="resetEdits">Reset</v-btn>
        <v-btn variant="tonal" class="ml-2" :disabled="!result" :loading="exporting === 'open'" @click="exportPdf('open')">Open PDF</v-btn>
        <v-btn class="ml-2" :disabled="!result" :loading="exporting === 'download'" @click="exportPdf('download')">Download PDF</v-btn>
        <v-btn variant="text" class="ml-2" @click="$emit('update:modelValue', false)">Close</v-btn>
      </v-toolbar>
      <v-progress-linear v-if="loading" indeterminate />

      <v-card-text class="rv-body">
        <p v-if="loadError" class="hint">{{ loadError }}</p>

        <div v-else-if="result" class="rv-grid">
          <!-- ── Cài đặt: ô đầu, ô chữ ký, khổ giấy ── -->
          <aside class="rv-settings">
            <h4>Header (top of report)</h4>
            <div v-for="(line, i) in edits.header" :key="`h${i}`" class="rv-line">
              <v-text-field v-model="line.text" :label="`Line ${i + 1}`" density="compact" hide-details />
              <v-select v-model="line.align" :items="ALIGN_ITEMS" density="compact" hide-details class="rv-align" />
              <v-checkbox-btn v-model="line.bold" title="Bold" />
              <v-text-field v-if="twoColumnHeader" v-model="line.right" :label="`Line ${i + 1} (right)`" density="compact" hide-details />
            </div>

            <h4>Signatures (bottom of report)</h4>
            <div class="rv-sign">
              <div>
                <p class="hint">Left</p>
                <div v-for="(cell, i) in edits.footer.left" :key="`l${i}`" class="rv-line">
                  <v-text-field v-model="cell.text" :label="`Left ${i + 1}`" density="compact" hide-details />
                  <v-checkbox-btn v-model="cell.bold" title="Bold" />
                </div>
              </div>
              <div>
                <p class="hint">Right</p>
                <div v-for="(cell, i) in edits.footer.right" :key="`r${i}`" class="rv-line">
                  <v-text-field v-model="cell.text" :label="`Right ${i + 1}`" density="compact" hide-details />
                  <v-checkbox-btn v-model="cell.bold" title="Bold" />
                </div>
              </div>
            </div>

            <h4>Page</h4>
            <div class="rv-line">
              <v-select v-model="edits.orientation" :items="ORIENTATION_ITEMS" label="Orientation" density="compact" hide-details />
              <v-text-field
                v-model.number="edits.footer.gapMm" type="number" min="0" max="60" label="Signature space (mm)"
                density="compact" hide-details
              />
            </div>
          </aside>

          <!-- ── Xem trước (cùng model với file PDF) ── -->
          <section class="rv-preview">
            <p v-if="model.truncated" class="hint warn">
              Only the first rows are shown because the report is too long.
            </p>
            <div class="paper">
              <template v-for="(line, i) in model.header" :key="`ph${i}`">
                <div
                  v-if="!line.right"
                  class="p-line"
                  :style="{ textAlign: line.align, fontWeight: line.bold ? 700 : 400, fontSize: `${line.size}pt`, marginTop: `${line.spaceBefore * 3.78}px` }"
                >{{ line.text }}</div>
                <div
                  v-else
                  class="p-line p-line-2"
                  :style="{ fontWeight: line.bold ? 700 : 400, fontSize: `${line.size}pt`, marginTop: `${line.spaceBefore * 3.78}px` }"
                >
                  <div :style="{ textAlign: line.align }">{{ line.text }}</div>
                  <div :style="{ textAlign: line.rightAlign, paddingLeft: line.rightAlign === 'left' ? '40%' : 0 }">{{ line.right }}</div>
                </div>
              </template>

              <div class="table-wrap">
                <table class="p-table">
                  <thead>
                    <tr>
                      <th
                        v-for="(c, i) in model.columns"
                        :key="`c${i}`"
                        :style="model.style ? { background: model.style.headFill, color: model.style.headText } : null"
                      >{{ c.label }}</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr v-if="!model.body.length">
                      <td :colspan="model.columns.length" class="empty">(Không có dữ liệu)</td>
                    </tr>
                    <tr v-for="(row, r) in model.body" :key="`r${r}`">
                      <td v-for="(cell, c) in row" :key="`c${c}`" :style="{ textAlign: model.columns[c].align }">{{ cell }}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <p v-if="model.total" class="p-total">{{ model.total }}</p>

              <div v-if="model.footer" class="p-sign">
                <div v-for="side in ['left', 'right']" :key="side" class="p-sign-col">
                  <template v-for="(cell, i) in model.footer[side]" :key="`${side}${i}`">
                    <div class="p-sign-cell" :style="{ fontWeight: cell.bold ? 700 : 400 }">{{ cell.text || '\u00a0' }}</div>
                    <div v-if="i + 1 === model.footer.gapAfter" :style="{ height: `${model.footer.gapMm * 3.78}px` }" />
                  </template>
                </div>
              </div>
            </div>
          </section>
        </div>
      </v-card-text>
    </v-card>
  </v-dialog>
</template>

<script setup>
const props = defineProps({
  modelValue: { type: Boolean, default: false },
  reportKey: { type: String, required: true },
  params: { type: Object, default: () => ({}) },
  title: { type: String, default: '' },
})
defineEmits(['update:modelValue'])

const { runReport, toModel, downloadPdf, openPdf } = useReport()
const snackbar = useSnackbarStore()

const ALIGN_ITEMS = [
  { title: 'Left', value: 'left' },
  { title: 'Center', value: 'center' },
  { title: 'Right', value: 'right' },
]
const ORIENTATION_ITEMS = [
  { title: 'Portrait', value: 'portrait' },
  { title: 'Landscape', value: 'landscape' },
]

const result = ref(null)
// Báo cáo có ô đầu hai cột (có dòng khai `right`) thì hiện thêm ô sửa chữ bên phải
const twoColumnHeader = computed(() => !!result.value?.defaults?.header?.some((l) => l.right))
const loading = ref(false)
const loadError = ref('')
const exporting = ref('') // '' | 'download' | 'open'
const edits = reactive({ header: [], footer: { left: [], right: [], gapMm: 25, gapAfter: 3 }, orientation: 'portrait' })

// Chép mặc định của báo cáo vào phần người dùng sửa
const resetEdits = () => {
  if (!result.value) return
  const d = JSON.parse(JSON.stringify(result.value.defaults))
  edits.header = d.header
  edits.footer = d.footer
  edits.orientation = result.value.report.orientation
}

// Model xem trước = đúng model dùng để vẽ PDF
const model = computed(() => toModel(result.value, {
  header: edits.header, footer: edits.footer, orientation: edits.orientation,
}))

// Mở khung thì tải báo cáo; đóng nhanh rồi mở báo cáo khác thì bỏ kết quả cũ
let request = 0
watch(() => props.modelValue, async (open) => {
  if (!open) return
  const id = ++request
  result.value = null
  loadError.value = ''
  loading.value = true
  try {
    const r = await runReport(props.reportKey, props.params)
    if (id !== request) return
    result.value = r
    resetEdits()
  } catch (e) {
    if (id !== request) return
    loadError.value = e.message || 'Failed to load the report.'
    snackbar.trigger({ message: loadError.value, color: 'error' })
  } finally {
    if (id === request) loading.value = false
  }
}, { immediate: true })

const exportPdf = async (mode) => {
  exporting.value = mode
  try {
    if (mode === 'open') {
      const ok = await openPdf(model.value)
      if (!ok) snackbar.trigger({ message: 'The browser blocked the new tab. Use Download PDF instead.', color: 'warning' })
    } else {
      await downloadPdf(model.value)
    }
  } catch (e) {
    snackbar.trigger({ message: e.message || 'Failed to create the PDF.', color: 'error' })
  } finally {
    exporting.value = ''
  }
}
</script>

<style scoped>
.rv-body { background: #f1f5f9; }
.rv-grid { display: grid; grid-template-columns: 360px minmax(0, 1fr); gap: 1rem; align-items: start; }
@media (max-width: 1000px) { .rv-grid { grid-template-columns: 1fr; } }
.rv-settings { background: #fff; border: 1px solid #e2e8f0; border-radius: 8px; padding: 0.75rem 1rem; }
.rv-settings h4 { margin: 0.75rem 0 0.5rem; font-size: 0.85rem; color: #475569; }
.rv-settings h4:first-child { margin-top: 0; }
.rv-line { display: flex; align-items: center; gap: 0.5rem; margin-bottom: 0.5rem; }
.rv-align { max-width: 110px; }
.rv-sign { display: grid; gap: 0.5rem; }
.hint { color: #64748b; font-size: 0.85rem; margin: 0 0 0.35rem; }
.hint.warn { color: #b45309; }

.rv-preview { overflow-x: auto; }
.paper { background: #fff; box-shadow: 0 1px 6px rgba(15, 23, 42, 0.18); padding: 1.5rem 2rem; min-width: 640px; color: #000; }
.p-line { line-height: 1.35; white-space: pre-wrap; }
.p-line-2 { display: grid; grid-template-columns: 1fr 1fr; }
.table-wrap { overflow-x: auto; margin-top: 0.75rem; }
.p-table { width: 100%; border-collapse: collapse; font-size: 0.85rem; }
.p-table th, .p-table td { border: 1px solid #777; padding: 4px 6px; vertical-align: middle; }
.p-table th { background: #e2e8f0; text-align: center; }
.p-table td.empty { text-align: center; color: #64748b; }
.p-total { font-weight: 700; margin: 0.5rem 0 0; }
.p-sign { display: grid; grid-template-columns: 1fr 1fr; margin-top: 1.5rem; }
.p-sign-col { text-align: center; }
.p-sign-cell { line-height: 1.6; }
</style>
