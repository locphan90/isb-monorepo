<!-- Chọn domain (chương trình) khi một sinh viên có hồ sơ ở nhiều domain -->
<template>
  <div class="wrap">
    <img src="/LogoISB.png" alt="ISB Logo" class="logo" />
    <p>Choose a program to continue.</p>
    <v-progress-circular v-if="loading" indeterminate />
    <v-btn
      v-for="d in domains"
      :key="d.domain"
      color="primary"
      class="text-none"
      :variant="d.domain === current ? 'flat' : 'outlined'"
      :loading="busy === d.domain"
      :disabled="!!busy"
      @click="choose(d.domain)"
    >
      {{ d.domain }} ({{ d.mssv }})
    </v-btn>
    <p v-if="!loading && !domains.length">No active student record was found for this account.</p>
    <v-btn variant="text" class="text-none" @click="signOut">Sign out</v-btn>
  </div>
</template>

<script setup>
definePageMeta({ layout: false })

const snackbar = useSnackbarStore()
const { signOut } = useStudentSelfProfile()
const domains = ref([])
const current = ref(null)
const loading = ref(true)
const busy = ref('')

const fail = () => snackbar.trigger({ message: 'Could not load your programs. Try again.', color: 'error' })

async function choose(domain) {
  busy.value = domain
  try {
    await $fetch('/api/student/domain', { method: 'POST', body: { domain } })
    // Tải lại cả trang để không còn dữ liệu của domain trước
    await navigateTo('/profile', { external: true })
  } catch {
    busy.value = ''
    fail()
  }
}

onMounted(async () => {
  try {
    const res = await $fetch('/api/student/domains')
    domains.value = res.domains
    current.value = res.current
    // Chỉ có một domain (vd phiên đăng nhập cũ): vào thẳng
    if (res.domains.length === 1 && res.current === null) await choose(res.domains[0].domain)
  } catch {
    fail()
  } finally {
    loading.value = false
  }
})
</script>

<style scoped>
.wrap { min-height: 100vh; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 1rem; padding: 1rem; text-align: center; }
.logo { width: 160px; }
</style>
