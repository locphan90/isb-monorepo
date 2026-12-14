<!--
  components/Admission/PreOfferFormModal.vue

  Form "Edit PRE-MBA Application" của Pre-Offer Manager (mở bằng icon Edit trên dòng). Style giống form Add / Edit Application
  (components/Admission/ApplicationFormModal.vue).
    - Mở lên: nạp bản ghi từ /api/pre-offer/detail; Update ghi qua /api/pre-offer/update (server kiểm quyền nút Edit + status).
    - Trường: Full Name, DOB, Gender, Phone No, Email, Entry Date, University, Major, ID No, Address, Adhoc Discount
      và checkbox Pre-MBA (PoE, PoF, PoM, PoMA, PoSM, PoAM, PoSB). Ánh xạ vào obj_json ở data/transformers/preOffer.js.
    - PreID (MSSV) và status không sửa ở đây.

  Dùng:  <PreOfferFormModal v-model="open" :record="row" @saved="reload" />   (record = dòng danh sách có `id`)
-->
<template>
  <v-dialog :model-value="modelValue" max-width="820" persistent scrollable @update:model-value="onDialogUpdate">
    <v-card>
      <v-card-title>Edit PRE-MBA Application</v-card-title>

      <v-card-text class="pre-offer-body">
        <div class="pre-offer-grid native-fields">
          <v-text-field v-model="form.fullName" label="Full Name" hide-details />
          <v-text-field v-model="form.dob" type="date" label="DOB" hide-details />
          <v-select v-model="form.gender" :items="GENDER_OPTIONS" label="Gender" hide-details />

          <v-text-field v-model="form.phoneNo" label="Phone No" hide-details />
          <v-text-field v-model="form.email" type="email" label="Email" hide-details />
          <v-text-field v-model="form.entryDate" type="date" label="Entry Date" hide-details />

          <v-text-field v-model="form.university" label="University" hide-details />
          <v-text-field v-model="form.major" label="Major" hide-details />
          <v-text-field v-model="form.idNo" label="ID No" hide-details />

          <v-text-field v-model="form.address" label="Address" hide-details />
          <v-select v-model="form.adhocDiscount" :items="discountOptions" label="Adhoc Discount" hide-details />
        </div>

        <div class="check-grid">
          <div v-for="(col, i) in PRE_OFFER_CHECK_COLUMNS" :key="i" class="check-col">
            <v-checkbox v-for="key in col" :key="key" v-model="form.checks[key]" :label="key" hide-details />
          </div>
        </div>
      </v-card-text>

      <v-card-actions>
        <v-btn :loading="saving || loadingRecord" :disabled="loadingRecord" @click="save">
          <AppIcon name="mdiCheck" :size="18" class="mr-1" />
          Update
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
import { GENDER_OPTIONS, ADHOC_DISCOUNT_OPTIONS } from '~/data/schemas/applicationForm.js'
import { PRE_OFFER_CHECK_COLUMNS } from '~/data/schemas/preOffer.js'
import { emptyPreOfferForm, preOfferToForm, validatePreOfferForm, formToPreOfferObjJson } from '~/data/transformers/preOffer.js'
import * as preOfferRepository from '~/data/repositories/preOfferRepository.js'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  // Dòng danh sách đang sửa (cần có `id`)
  record: { type: Object, default: null },
})
const emit = defineEmits(['update:modelValue', 'saved'])

const snackbar = useSnackbarStore()

const form = reactive(emptyPreOfferForm())
const original = ref(null) // obj_json hiện có của bản ghi (để biết ô nào bị xóa trắng)
const loadingRecord = ref(false)
const saving = ref(false)

// Adhoc Discount cũ có thể nằm ngoài danh sách chọn: vẫn đưa vào để không mất giá trị khi mở sửa
const discountOptions = computed(() => {
  const v = form.adhocDiscount
  return v !== null && v !== undefined && !ADHOC_DISCOUNT_OPTIONS.includes(v) ? [v, ...ADHOC_DISCOUNT_OPTIONS] : ADHOC_DISCOUNT_OPTIONS
})

// Mỗi lần mở: nạp bản ghi đầy đủ từ server
watch(
  () => props.modelValue,
  async (open) => {
    if (!open) return
    original.value = null
    Object.assign(form, emptyPreOfferForm())
    if (!props.record) return
    loadingRecord.value = true
    try {
      const rec = await preOfferRepository.fetchPreOffer(props.record.id)
      original.value = rec.obj_json
      Object.assign(form, preOfferToForm(rec.mssv, rec.obj_json))
    } catch (e) {
      snackbar.trigger({ message: e.message || 'Failed to load the record.', color: 'error' })
      close()
    } finally {
      loadingRecord.value = false
    }
  }
)

function close() {
  emit('update:modelValue', false)
}

function onDialogUpdate(val) {
  if (!saving.value) emit('update:modelValue', val)
}

async function save() {
  const error = validatePreOfferForm(form)
  if (error) {
    snackbar.trigger({ message: error, color: 'error' })
    return
  }
  saving.value = true
  try {
    await preOfferRepository.updatePreOffer(props.record.id, formToPreOfferObjJson(form, original.value))
    snackbar.trigger({ message: 'Application updated.', color: 'success' })
    emit('saved')
    close()
  } catch (e) {
    snackbar.trigger({ message: e.message || 'Failed to save.', color: 'error' })
  } finally {
    saving.value = false
  }
}
</script>

<style scoped>
.pre-offer-body { max-height: 70vh; }

/* 3 cột như hình mẫu; màn hẹp tự rút về 2 rồi 1 cột */
.pre-offer-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 16px;
}

/* 2 cột checkbox như hình mẫu */
.check-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
  margin-top: 20px;
}

@media (max-width: 700px) {
  .pre-offer-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@media (max-width: 480px) {
  .pre-offer-grid { grid-template-columns: minmax(0, 1fr); }
  .check-grid { grid-template-columns: minmax(0, 1fr); }
}
</style>
