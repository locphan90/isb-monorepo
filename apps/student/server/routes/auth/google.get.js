// apps/student/server/routes/auth/google.get.js
// Đăng nhập Google cho SINH VIÊN (app riêng, tách hẳn khỏi /auth/google của app staff).
// Cần thêm redirect URI https://<domain-sinh-vien>/auth/google vào OAuth client trong Google Cloud Console.
export default defineOAuthGoogleEventHandler({
  config: {
    scope: ['email', 'profile'],
    // Luôn hiện màn hình chọn tài khoản: sau khi đăng xuất không tự vào lại bằng tài khoản cũ
    authorizationParams: { prompt: 'select_account' },
  },
  async onSuccess(event, { user }) {
    const email = user.email?.trim()
    if (!email) return sendRedirect(event, '/login?error=no_email')
    if (user.email_verified === false) return sendRedirect(event, '/login?error=no_email')

    try {
      // Các hồ sơ đăng nhập được (mọi status sinh viên trừ đã xóa / thôi học)
      const records = await rpcOrThrow(event, 'list_student_domains', { p_email: email })
      const domains = [...new Set(records.map((r) => r.domain))]
      // Hai hồ sơ trong cùng một domain: không biết chọn hồ sơ nào
      if (records.length > domains.length) return sendRedirect(event, '/login?error=email_duplicated')

      // Lời mời đăng ký PRE-MBA (tbl_premba_invite). Với sinh viên, lỗi tra cứu chỉ ghi log: không chặn đăng nhập.
      const hasInvite = async () => {
        const { data: inv, error: invErr } = await useSupabaseAdmin(event).rpc('premba_invite_status', { p_email: email })
        if (invErr) throw invErr
        return !!inv
      }

      if (!records.length) {
        // Không phải sinh viên: chỉ người được gửi link đăng ký PRE-MBA mới vào được, và chỉ thấy trang đăng ký
        if (await hasInvite()) {
          await replaceUserSession(event, { user: { email, name: user.name, avatar: user.picture, role: 'premba' } })
          return sendRedirect(event, '/premba-register')
        }
        console.warn(`[Student Auth] Email ${email} not found in tbl_student.`)
        return sendRedirect(event, '/login?error=not_registered')
      }

      let prembaInvite = false
      try {
        prembaInvite = await hasInvite()
      } catch (e) {
        console.warn('[Student Auth] PRE-MBA invite lookup failed:', e?.message || e)
      }

      const account = {
        email,
        name: user.name,
        avatar: user.picture,
        role: 'student',
        domains,
        ...(prembaInvite ? { prembaInvite: true } : {}),
      }
      // Nhiều domain: để sinh viên chọn rồi mới vào
      if (domains.length > 1) {
        await replaceUserSession(event, { user: account })
        return sendRedirect(event, '/select-domain')
      }
      await signInDomain(event, account, records[0])
      return sendRedirect(event, '/profile')
    } catch (err) {
      console.error('[Student Auth] Lookup failed:', err?.message || err)
      return sendRedirect(event, '/login?error=db_error')
    }
  },
  onError(event, error) {
    console.error('[Student Auth] Google OAuth callback error:', error)
    return sendRedirect(event, '/login?error=auth_failed')
  },
})
