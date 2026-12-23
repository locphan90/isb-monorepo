<!--
  View Grades: bảng điểm xem nhanh trên màn hình (không xuất PDF). Mở là tải ngay.
  Dữ liệu lấy từ báo cáo `student-grades` (server kiểm quyền menu + nút view_grades và domain của sinh viên).
-->
<template>
  <v-dialog :model-value="modelValue" max-width="760" scrollable @update:model-value="$emit('update:modelValue', $event)">
    <v-card v-if="student">
      <v-card-title>Grades</v-card-title>
      <v-card-text>
        <p class="student-name">{{ student.obj_json?.objProfile?.FullName }} — {{ student.mssv }}</p>

        <v-progress-linear v-if="loading" indeterminate />
        <p v-else-if="error" class="error-text">{{ error }}</p>
        <p v-else-if="!hasGrades" class="empty">This student has no grades yet.</p>

        <div v-else class="table-wrap">
          <table class="grades">
            <thead>
              <tr><th>Subject</th><th>Course</th><th class="num">Mark</th><th class="num">Grade</th></tr>
            </thead>
            <tbody>
              <tr v-for="(r, i) in rows" :key="i">
                <td>{{ r.subject || '—' }}</td>
                <td>{{ r.course_name || '—' }}</td>
                <td class="num">{{ r.course_total ?? '—' }}</td>
                <td class="num">{{ r.grade || '—' }}</td>
              </tr>
            </tbody>
          </table>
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
const props = defineProps({
  modelValue: { type: Boolean, default: false },
  student: { type: Object, default: null },
  menuKey: { type: String, required: true },
})
defineEmits(['update:modelValue'])

const { runReport } = useReport()

const rows = ref([])
const loading = ref(false)
const error = ref('')
// Có ít nhất một môn có điểm hoặc hạng thì mới hiện bảng; môn chưa có điểm trong bảng hiện dấu —
const hasGrades = computed(() => rows.value.some((r) => (r.course_total !== null && r.course_total !== undefined) || r.grade))

let requestId = 0 // đổi sinh viên khi đang tải thì bỏ kết quả cũ
watch(
  () => [props.modelValue, props.student?.mssv],
  async ([open, mssv]) => {
    const id = ++requestId
    rows.value = []
    error.value = ''
    loading.value = false
    if (!open || !mssv) return
    loading.value = true
    try {
      const result = await runReport('student-grades', { mssv, menu_key: props.menuKey })
      if (id === requestId) rows.value = result.rows || []
    } catch (e) {
      if (id === requestId) error.value = e.message
    } finally {
      if (id === requestId) loading.value = false
    }
  },
  { immediate: true },
)
</script>

<style scoped>
.student-name { font-weight: 600; margin-bottom: 12px; }
.empty { color: #64748b; padding: 1rem 0; text-align: center; }
.error-text { color: #dc2626; }
.table-wrap { overflow-x: auto; }
table.grades { width: 100%; border-collapse: collapse; font-size: 0.9rem; }
table.grades th { text-align: left; font-size: 0.8rem; color: #64748b; padding: 0.5rem 0.75rem; border-bottom: 1px solid #e2e8f0; }
table.grades td { padding: 0.5rem 0.75rem; border-bottom: 1px solid #f1f5f9; }
table.grades .num { text-align: center; }
</style>
