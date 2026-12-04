<!--
  components/StudentProfile/ConvertToStudentModal.vue

  Chuyển hồ sơ application đang Offered thành sinh viên chính thức (action convert_to_student của menu Admission).
  Nhập MSSV thật + Class. Server (/api/application/convert) đổi MSSV từ ApplicationID sang MSSV mới, ghi Class, lưu
  ApplicationID cũ vào objProfile.ApplicationID và chuyển status về 1. Xong thì hồ sơ rời danh sách Admission (chỉ liệt kê application).

  Dùng: <ConvertToStudentModal v-model="open" :application="row" @converted="reload" />   (row: dòng có id, mssv, obj_json)
-->
<template>
  <v-dialog :model-value="modelValue" max-width="480" persistent @update:model-value="$emit('update:modelValue', $event)">
    <v-card v-if="application">
      <v-card-title>Convert to Student</v-card-title>
      <v-card-text>
        <p class="who">{{ application.obj_json?.objProfile?.FullName }} — ApplicationID {{ application.mssv }}</p>
        <div class="fields edit-grid native-fields">
          <v-text-field v-model="mssv" label="MSSV" hide-details autofocus />
          <v-text-field v-model="klass" label="Class" hide-details />
        </div>
        <p class="note">ApplicationID is kept in the student's data (Application ID).</p>
      </v-card-text>
      <v-card-actions>
        <v-spacer />
        <v-btn :loading="saving" @click="save">Convert</v-btn>
        <v-btn :disabled="saving" @click="close">Cancel</v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>

<script setup>
import { isValidMssv } from '~/data/transformers/studentJson.js'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  application: { type: Object, default: null },
})
const emit = defineEmits(['update:modelValue', 'converted'])

const { convertApplicationToStudent } = useStudentData()
const snackbar = useSnackbarStore()

const mssv = ref('')
const klass = ref('')
const saving = ref(false)

// Mỗi lần mở: form trống (Class gợi ý từ dữ liệu nếu hồ sơ đã có)
watch(
  () => props.modelValue,
  (open) => {
    if (!open) return
    mssv.value = ''
    klass.value = String(props.application?.obj_json?.objProfile?.Klass ?? '')
  }
)

function close() {
  emit('update:modelValue', false)
}

async function save() {
  const m = mssv.value.trim()
  const k = klass.value.trim()
  if (!isValidMssv(m)) return snackbar.trigger({ message: 'Enter a valid MSSV (letters, digits, ".", "_", "-").', color: 'error' })
  if (!k || k.length > 50) return snackbar.trigger({ message: 'Enter the Class (up to 50 characters).', color: 'error' })

  saving.value = true
  try {
    await convertApplicationToStudent(props.application.id, m, k)
    snackbar.trigger({ message: `Converted to student ${m}.`, color: 'success' })
    emit('converted')
    close()
  } catch (e) {
    snackbar.trigger({ message: e.message || 'Failed to convert.', color: 'error' })
  } finally {
    saving.value = false
  }
}
</script>

<style scoped>
.who { font-weight: 600; margin-bottom: 12px; }
.fields { display: grid; gap: 12px; }
.note { margin-top: 12px; font-size: 0.85rem; color: #64748b; }
</style>
