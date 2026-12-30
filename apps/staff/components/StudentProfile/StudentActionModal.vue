<!--
  components/StudentProfile/StudentActionModal.vue

  Modal DÙNG CHUNG cho mọi action trong data/schemas/studentActions.js — mở ra
  đúng nội dung theo `type` (khớp field `modal` của từng action).

  - `grades`: mở StudentGradesModal (bảng điểm xem nhanh trên màn hình).
  - Các type còn lại (payment/sendSchedule) vẫn là KHUNG (TODO) — nối dữ
  liệu thật khi có bảng tương ứng. Thêm action mới: 1 dòng trong studentActionDefs + gán cho menu
  trong menuStudentActions (data/schemas/studentActions.js), rồi thêm 1 nhánh v-else-if bên dưới
  và 1 dòng trong TITLES.
-->
<template>
  <!-- View Grades: khung bảng điểm, mở là xem ngay -->
  <StudentGradesModal
    :model-value="modelValue && type === 'grades'"
    :student="type === 'grades' ? student : null"
    :menu-key="menuKey"
    @update:model-value="onDialogUpdate"
  />

  <!-- Edit Application: form đầy đủ của Admission (nạp hồ sơ đủ mọi trường từ server, không theo Student Data Display) -->
  <ApplicationFormModal
    :model-value="modelValue && type === 'editApplication'"
    :application="type === 'editApplication' ? student : null"
    @update:model-value="onDialogUpdate"
    @saved="emit('saved')"
  />

  <!-- Convert to Student: nhập MSSV + Class cho hồ sơ Offered -->
  <ConvertToStudentModal
    :model-value="modelValue && type === 'convertToStudent'"
    :application="type === 'convertToStudent' ? student : null"
    @update:model-value="onDialogUpdate"
    @converted="emit('converted')"
  />

  <!-- Change Status (Student Advisor): lịch sử + đổi status -->
  <ChangeStatusModal
    :model-value="modelValue && type === 'changeStatus'"
    :student="type === 'changeStatus' ? student : null"
    :menu-key="menuKey"
    @update:model-value="onDialogUpdate"
    @saved="emit('saved')"
  />

  <!-- Update English Test (Student Advisor) -->
  <EnglishTestModal
    :model-value="modelValue && type === 'englishTest'"
    :student="type === 'englishTest' ? student : null"
    :menu-key="menuKey"
    @update:model-value="onDialogUpdate"
    @saved="emit('saved')"
  />

  <!-- Print (Student Advisor): danh sách mẫu in PDF -->
  <PrintDocumentsModal
    :model-value="modelValue && type === 'print'"
    :student="type === 'print' ? student : null"
    :menu-key="menuKey"
    @update:model-value="onDialogUpdate"
  />

  <v-dialog :model-value="modelValue && type !== 'englishTest' && type !== 'print' && type !== 'grades' && type !== 'editApplication' && type !== 'convertToStudent' && type !== 'changeStatus'" :max-width="type === 'edit' ? 900 : 600" @update:model-value="onDialogUpdate">
    <v-card v-if="student">
      <v-card-title>{{ title }}</v-card-title>
      <v-card-text :class="{ 'scrollable-content': type === 'edit' }">
        <p class="student-name">{{ student.obj_json?.objProfile?.FullName }} — {{ student.mssv }}</p>

        <p v-if="type === 'payment'">
          TODO: connect real payment status data.
        </p>
        <p v-else-if="type === 'sendSchedule'">
          TODO: send the class schedule to the student (email / notification).
        </p>

        <template v-else-if="type === 'edit'">
          <StudentProfileForm v-if="editData" :model-value="editData" :menu-key="menuKey" />
          <p v-if="feedback" class="feedback" :class="{ 'feedback--error': isError }">{{ feedback }}</p>
        </template>
      </v-card-text>
      <v-card-actions>
        <v-btn v-if="type === 'edit'" color="error" :loading="deleting" @click="handleDelete">Delete</v-btn>
        <v-spacer />
        <v-btn v-if="type === 'edit'" :loading="saving" @click="handleSave">Save</v-btn>
        <v-btn @click="close">Close</v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>

<script setup>
const props = defineProps({
  modelValue: { type: Boolean, default: false },
  type: { type: String, default: null },
  student: { type: Object, default: null },
  menuKey: { type: String, required: true }, // menu (phòng ban) đang thao tác: server dùng để kiểm tra quyền và nhóm dữ liệu được sửa
})
const emit = defineEmits(['update:modelValue', 'saved', 'deleted', 'converted'])

const { updateStudent, retireStudent } = useStudentData()

const TITLES = {
  grades: 'View Grades',
  payment: 'Payment Status',
  sendSchedule: 'Send Schedule',
  edit: 'Edit Student',
  editApplication: 'Edit Application',
  convertToStudent: 'Convert to Student',
}
const title = computed(() => TITLES[props.type] || '')

// Bản nháp đang sửa (clone rời khỏi student.obj_json thật) — chỉ ghi
// ngược vào dữ liệu thật khi bấm Save, bấm Close/huỷ thì bỏ hết thay đổi.
const editData = ref(null)
const saving = ref(false)
const deleting = ref(false)
const feedback = ref('')
const isError = ref(false)

watch(
  () => [props.modelValue, props.type, props.student],
  () => {
    feedback.value = ''
    isError.value = false
    if (props.modelValue && props.type === 'edit' && props.student) {
      editData.value = JSON.parse(JSON.stringify(props.student.obj_json || {}))
    } else {
      editData.value = null
    }
  }
)

function close() {
  emit('update:modelValue', false)
}

function onDialogUpdate(val) {
  emit('update:modelValue', val)
}

async function handleSave() {
  saving.value = true
  feedback.value = ''
  isError.value = false
  try {
    await updateStudent(props.student.id, editData.value, props.menuKey)
    emit('saved')
    close()
  } catch (e) {
    feedback.value = e.message || 'Failed to save.'
    isError.value = true
  } finally {
    saving.value = false
  }
}

async function handleDelete() {
  const name = props.student.obj_json?.objProfile?.FullName || props.student.mssv
  if (!confirm(`Delete ${name}? This sets the record inactive (status 0-DELETED) — it will not be permanently removed.`)) {
    return
  }

  deleting.value = true
  feedback.value = ''
  isError.value = false
  try {
    await retireStudent(props.student.id, props.menuKey)
    emit('deleted')
    close()
  } catch (e) {
    feedback.value = e.message || 'Failed to delete.'
    isError.value = true
  } finally {
    deleting.value = false
  }
}
</script>

<style scoped>
.student-name {
  font-weight: 600;
  margin-bottom: 12px;
}
.scrollable-content {
  max-height: 65vh;
  overflow-y: auto;
}
.feedback {
  font-size: 0.9rem;
  color: #16a34a;
  margin-top: 12px;
}
.feedback--error { color: #dc2626; }
</style>
