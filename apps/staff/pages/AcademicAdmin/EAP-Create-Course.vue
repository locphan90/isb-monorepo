<!--
  Academic Admin > Create Course (domain EAP)
  Trang tạm để TRẮNG, sẽ làm sau. Menu của trang này khai ở config/menu.js (key `academic-course-create-eap`, domain EAP): có node phân quyền
  RIÊNG, tách khỏi trang MBA-Create-Course. Khi làm trang, nút nào cần phân quyền thì dùng PermBtn với COURSE_EAP_MENU_KEY (data/schemas/courseSchema.js):
    <PermBtn :menu-key="COURSE_EAP_MENU_KEY" btn-key="ten_nut" label="Tên nút" @click="...">...</PermBtn>
  Nút sẽ tự xuất hiện dưới node "Create Course (EAP)" trong cây phân quyền (User Manager / Access Menu) sau khi trang được mở một lần;
  API của trang EAP kiểm tra quyền bằng requireAdminAccess(event, COURSE_EAP_MENU_KEY, btn).
-->
<template>
  <div />
</template>

<script setup>
definePageMeta({ title: 'Create Course — Academic Admin' })
</script>
