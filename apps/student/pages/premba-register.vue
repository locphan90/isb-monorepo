<!--
  apps/student/pages/premba-register.vue
  Form ĐĂNG KÝ PRE-MBA. Chỉ vào được khi email Google đã được staff gửi link (Admission > Pre-Offer Manager).
    - Lần đầu: nộp form -> tạo bản ghi PREMBA (MSSV = PRE_ + 6 chữ cái hoa, status Prospect).
    - Đăng nhập lại: form hiện lại dữ liệu đã nhập và sửa được, cho tới khi staff xử lý hồ sơ (khi đó chỉ xem).
  Các trường giống form "Edit PRE-MBA Application" của Pre-Offer Manager (khai ở packages/core/data/schemas/prembaApplicant.js);
  Email lấy từ lời mời (không sửa). Chặn truy cập đã làm ở middleware/auth.global.ts; DB kiểm tra lời mời ở mỗi lần gọi.
-->
<script setup>
import { PREMBA_APPLICANT_FIELDS } from '#core/data/schemas/prembaApplicant'

// Tiêu đề trang do header đảm nhiệm (definePageMeta.title), form không lặp lại tiêu đề
definePageMeta({ layout: 'student', title: 'PRE-MBA Registration' })

const { loading, saving, loaded, notInvited, mssv, locked, registered, form, errors, dirty, load, submit, signOut } = usePrembaRegistration()

const inputType = (f) => (f.type === 'date' ? 'date' : f.type === 'email' ? 'email' : 'text')

onMounted(load)
</script>

<template>
  <div class="premba-page native-fields">
    <p v-if="!loaded && loading" class="loading">Loading...</p>

    <!-- Phiên hợp lệ nhưng email này chưa được gửi link (hoặc lời mời đã bị hủy) -->
    <v-alert v-else-if="notInvited" type="warning" variant="tonal">
      This Google account has not been sent a PRE-MBA registration link. Please contact ISB Admission, or sign in with the
      email address that received the link.
      <template #append>
        <v-btn variant="text" @click="signOut">Use another account</v-btn>
      </template>
    </v-alert>

    <template v-else-if="loaded">
      <v-alert v-if="locked" type="warning" variant="tonal" class="mb-4">
        Your application is now being processed, so it can no longer be changed. Please contact ISB Admission if you need to
        change anything.
      </v-alert>
      <v-alert v-else-if="registered" type="success" variant="tonal" class="mb-4">
        Your registration has been submitted. You can still update your information below.
      </v-alert>
      <v-alert v-else type="info" variant="tonal" class="mb-4">
        Please fill in your information to register for PRE-MBA. You can come back later and update it by signing in with
        the same Google account.
      </v-alert>

      <div v-if="registered" class="id-row">
        <span class="id-label">Your PreID</span>
        <span class="mssv-badge">{{ mssv }}</span>
      </div>

      <v-form @submit.prevent="submit">
        <div class="premba-grid">
          <template v-for="f in PREMBA_APPLICANT_FIELDS" :key="f.key">
            <v-select
              v-if="f.type === 'select'"
              v-model="form[f.key]"
              :items="f.options"
              :label="f.label"
              :error-messages="errors[f.key]"
              :disabled="locked"
              clearable
              hide-details="auto"
            />
            <v-text-field
              v-else
              v-model="form[f.key]"
              :label="f.label"
              :type="inputType(f)"
              :error-messages="errors[f.key]"
              :readonly="f.readOnly"
              :disabled="locked && !f.readOnly"
              hide-details="auto"
            />
          </template>
        </div>

        <v-btn v-if="!locked" type="submit" color="primary" class="mt-5" :loading="saving" :disabled="registered && !dirty">
          {{ registered ? 'Update' : 'Register' }}
        </v-btn>
      </v-form>
    </template>
  </div>
</template>

<style scoped>
.premba-page {
  max-width: 900px;
}

.loading {
  color: #94a3b8;
}

.id-row {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 16px;
}

.id-label {
  font-size: 0.8rem;
  color: #64748b;
}

.mssv-badge {
  display: inline-block;
  background: #eef2ff;
  color: #3730a3;
  font-size: 0.85rem;
  padding: 2px 8px;
  border-radius: 6px;
}

/* 3 cột như form Edit PRE-MBA Application bên staff; màn hẹp tự rút về 2 rồi 1 cột */
.premba-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 16px;
}

@media (max-width: 700px) {
  .premba-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 480px) {
  .premba-grid {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
