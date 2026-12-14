<template>
  <StudentProfileTable menu-key="admission" detail-route="/Admission/Student-Detail">
    <!-- Nút Add Application cạnh nút Search; lưu xong tải lại danh sách -->
    <template #toolbar="{ reload }">
      <PermBtn menu-key="admission" btn-key="add_application" label="Add Application" @click="addOpen = true">
        <AppIcon name="mdiAccountPlus" :size="18" class="mr-1" />
        Add Application
      </PermBtn>
      <ApplicationFormModal v-model="addOpen" @saved="reload" />
    </template>
  </StudentProfileTable>
</template>

<script setup>
definePageMeta({ title: 'Admission - Offer Manager' })

const addOpen = ref(false)
</script>
