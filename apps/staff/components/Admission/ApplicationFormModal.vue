<!--
  components/Admission/ApplicationFormModal.vue

  Form "Add Application" của menu Admission (mở bằng nút Add Application cạnh nút Search ở Student List).
  Form này THAY form nhập sinh viên (Registrar > Add Student, tạm thời không dùng):
    - ApplicationID = MSSV của tbl_student.
    - Các thông tin còn lại vào obj_json giống khi nhập sinh viên (ánh xạ ở data/transformers/applicationForm.js).
  Lưu qua useStudentData().createStudent -> POST /api/students/create (server kiểm tra quyền nút add_application
  của menu admission và kiểm tra lại dữ liệu).

  Chế độ SỬA: truyền `application` (dòng sinh viên có id, mssv) -> form nạp hồ sơ đầy đủ từ /api/application/detail, ApplicationID
  không sửa được, Update ghi qua /api/application/update (chỉ hồ sơ status 20-29).

  Dùng:
    <ApplicationFormModal v-model="open" @saved="reload" />                       (thêm mới)
    <ApplicationFormModal v-model="open" :application="row" @saved="reload" />    (sửa)

  - Hai nút Update làm CÙNG một việc (lưu hồ sơ), chỉ khác số mục Exemption được tick: "Update" tối đa 2 mục, "Update wz ISB Exemption" tối đa 4 mục
    (EXEMPTION_LIMITS ở data/schemas/applicationForm.js). Chọn dư thì báo lại bằng thông báo và KHÔNG lưu. Server chỉ chặn ở mức tối đa 4.
  - Ô FOP (ISB / <>ISB, tạm thời) lưu vào objProfile.FOP.
  - Giá trị mặc định (học phí, Amount to Accept...) và danh sách lựa chọn khai ở data/schemas/applicationForm.js.
-->
<template>
  <v-dialog :model-value="modelValue" max-width="1100" persistent scrollable @update:model-value="onDialogUpdate">
    <v-card>
      <v-card-title>{{ isEdit ? 'Edit Application' : 'Add Application' }}</v-card-title>

      <v-card-text class="app-form-body">
        <div class="app-grid edit-grid native-fields">
          <v-text-field v-model="form.applicationId" label="ApplicationID" :disabled="isEdit" hide-details />
          <v-select v-if="programs.length" v-model="form.prg" :items="programs" label="PRG" hide-details />
          <v-text-field v-else v-model="form.prg" label="PRG" hide-details />
          <v-text-field v-model="form.moet" label="MOET" class="span-2" hide-details />

          <v-text-field v-model="form.familyName" label="Family/Middle Name" hide-details />
          <v-text-field v-model="form.givenName" label="Given Name" hide-details />
          <v-text-field v-model="form.dob" type="date" label="DOB" hide-details />
          <v-select v-model="form.gender" :items="GENDER_OPTIONS" label="Gender" hide-details />

          <v-text-field v-model="form.phoneNo" label="Phone No" hide-details />
          <v-text-field v-model="form.email" type="email" label="Email" hide-details />
          <v-text-field v-model="form.idNo" label="ID No" hide-details />
          <v-text-field v-model="form.doi" type="date" label="DOI" hide-details />

          <v-select v-model="form.entryQ" :items="entryQuarters" label="Entry Q" hide-details />
          <v-text-field v-model="form.university" label="University" hide-details />
          <v-text-field v-model="form.gradCountry" label="Grad Country" hide-details />
          <v-text-field v-model="form.gradYear" label="GradYear" hide-details />

          <v-select v-model="form.englishTest" :items="ENGLISH_TEST_OPTIONS" label="English Test" hide-details />
          <v-text-field v-model="form.testScore" label="Test Score" hide-details />
          <v-text-field v-model="form.testDate" type="date" label="Test Date" hide-details />
          <v-text-field v-model="form.trfNo" label="TRF No" hide-details />

          <!-- Sub Band: 4 ô nhỏ L R W S trên cùng một hàng, mỗi ô lưu thành số riêng (objEng.SubBandL/R/W/S) -->
          <div class="span-2 sub-band">
            <v-text-field
              v-for="b in SUB_BAND_FIELDS"
              :key="b.model"
              v-model="form[b.model]"
              type="number"
              min="0"
              step="0.5"
              :label="b.label"
              hide-details
            />
          </div>
          <v-text-field v-model="form.submissionDate" type="date" label="Submission Date" hide-details />
          <v-text-field v-model="form.tuitionFee" type="number" min="0" label="Tuition Fee" hide-details />

          <v-select v-model="form.adhocDiscount" :items="ADHOC_DISCOUNT_OPTIONS" label="Adhoc Discount" hide-details />
          <v-text-field v-model="form.amountToAccept" type="number" min="0" label="Amount to Accept" hide-details />
          <v-checkbox v-model="form.adhocSchedule" label="Adhoc Schedule" hide-details />
          <v-select v-model="form.fop" :items="FOP_OPTIONS" label="FOP" clearable hide-details />
        </div>

        <div class="check-grid">
          <div v-for="col in APPLICATION_CHECK_COLUMNS" :key="col.group" class="check-col">
            <div class="check-title">{{ col.title }}</div>
            <v-checkbox
              v-for="item in col.items"
              :key="item.key"
              v-model="form.checks[checkKey(col.group, item.key)]"
              :label="item.label"
              hide-details
            />
          </div>
        </div>
      </v-card-text>

      <v-card-actions>
        <!-- Hai nút giống hệt nhau, chỉ khác giới hạn số mục Exemption (Update: 2, Update wz ISB Exemption: 4) -->
        <v-btn :loading="saving && savingMode === 'standard'" :disabled="loadingApp || saving" @click="save('standard')">Update</v-btn>
        <v-btn color="warning" :loading="saving && savingMode === 'isb'" :disabled="loadingApp || saving" @click="save('isb')">
          <AppIcon name="mdiAlert" :size="18" class="mr-1" />
          Update wz ISB Exemption
        </v-btn>
        <v-spacer />
        <v-btn variant="text" :disabled="saving" @click="close">
          <AppIcon name="mdiClose" :size="18" class="mr-1" />
          Close
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>

<script setup>
import { todayVN } from '#core/data/transformers/scheduleDates'
import {
  APPLICATION_CHECK_COLUMNS, GENDER_OPTIONS, ENGLISH_TEST_OPTIONS, ADHOC_DISCOUNT_OPTIONS, SUB_BAND_FIELDS, FOP_OPTIONS,
} from '~/data/schemas/applicationForm.js'
import { PROGRAMS_BY_DOMAIN } from '~/data/schemas/subjectSchema.js'
import {
  emptyApplicationForm, entryQuarterOptions, checkKey, validateApplicationForm, validateExemptionLimit, applicationToStudent, studentToApplication,
} from '~/data/transformers/applicationForm.js'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  // Có truyền = chế độ SỬA hồ sơ này (dòng sinh viên: id, mssv)
  application: { type: Object, default: null },
})
const emit = defineEmits(['update:modelValue', 'saved'])

const { createStudent, fetchApplication, updateApplication } = useStudentData()
const snackbar = useSnackbarStore()
const { user } = storeToRefs(useUserStore())

// Program (PRG) theo domain đang chọn của người dùng; domain chưa khai danh sách thì nhập tay
const programs = computed(() => PROGRAMS_BY_DOMAIN[user.value.domain] ?? [])
const isEdit = computed(() => !!props.application)
const original = ref(null) // obj_json hiện có của hồ sơ đang sửa (để biết ô nào bị xóa trắng)
const loadingApp = ref(false)
// Entry Q của hồ sơ cũ có thể nằm ngoài 8 quý gần đây: vẫn đưa vào danh sách để không mất giá trị khi mở sửa
const entryQuarters = computed(() => {
  const list = entryQuarterOptions(todayVN())
  return form.entryQ && !list.includes(form.entryQ) ? [form.entryQ, ...list] : list
})

const form = reactive(emptyApplicationForm(todayVN()))
const saving = ref(false)
const savingMode = ref('standard') // nút đang lưu: 'standard' (Update) | 'isb' (Update wz ISB Exemption)

// Mỗi lần mở: thêm mới -> form trống; sửa -> nạp hồ sơ đầy đủ từ server
watch(
  () => props.modelValue,
  async (open) => {
    if (!open) return
    original.value = null
    Object.assign(form, emptyApplicationForm(todayVN()))
    if (!props.application) return
    loadingApp.value = true
    try {
      const app = await fetchApplication(props.application.id)
      original.value = app.obj_json
      Object.assign(form, studentToApplication(app.mssv, app.obj_json, todayVN()))
    } catch (e) {
      snackbar.trigger({ message: e.message || 'Failed to load the application.', color: 'error' })
      close()
    } finally {
      loadingApp.value = false
    }
  }
)

function close() {
  emit('update:modelValue', false)
}

function onDialogUpdate(val) {
  if (!saving.value) emit('update:modelValue', val)
}

// mode: 'standard' = nút Update (tối đa 2 mục Exemption), 'isb' = nút Update wz ISB Exemption (tối đa 4 mục). Còn lại hai nút giống nhau.
async function save(mode = 'standard') {
  const error = validateApplicationForm(form) || validateExemptionLimit(form, mode)
  if (error) {
    snackbar.trigger({ message: error, color: 'error' })
    return
  }

  savingMode.value = mode
  saving.value = true
  try {
    if (isEdit.value) {
      const { objJson: edited } = applicationToStudent(form, original.value)
      await updateApplication(props.application.id, edited)
      snackbar.trigger({ message: 'Application updated.', color: 'success' })
      emit('saved')
      close()
      return
    }
    const { mssv, objJson } = applicationToStudent(form)
    // domain = domain đang chọn của người tạo, ghi vào cột `domain` của tbl_student (server xác nhận lại theo user)
    await createStudent(mssv, objJson, user.value.domain)
    snackbar.trigger({ message: 'Application saved.', color: 'success' })
    emit('saved')
    close()
  } catch (e) {
    snackbar.trigger({ message: e.message || 'Failed to save the application.', color: 'error' })
  } finally {
    saving.value = false
  }
}
</script>

<style scoped>
.app-form-body { max-height: 70vh; }

/* 4 cột như hình mẫu; màn hẹp tự rút về 2 rồi 1 cột */
.app-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 16px;
}
.span-2 { grid-column: span 2; }
.sub-band { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px; }

.check-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 16px;
  margin-top: 20px;
}
.check-title {
  font-size: 0.9rem;
  font-weight: 600;
  color: #64748b;
  margin-bottom: 4px;
}

@media (max-width: 900px) {
  .app-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@media (max-width: 600px) {
  .app-grid { grid-template-columns: minmax(0, 1fr); }
  .span-2 { grid-column: auto; }
  .check-grid { grid-template-columns: minmax(0, 1fr); }
}
</style>
