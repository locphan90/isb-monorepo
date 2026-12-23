// Lớp mỏng gọi repository + transformer; lỗi được đổi thành Error có câu thông báo để page hiện snackbar
import { eapRateRepository as repo } from '~/data/repositories/eapRateRepository'
import { validateRateForm, toRateRow, rateErrorMessage } from '~/data/transformers/eapRateTransformer'

export const useEapRate = () => {
  const wrap = async (fn) => {
    try {
      return await fn()
    } catch (e) {
      throw new Error(rateErrorMessage(e))
    }
  }

  return {
    fetchRates: (domain) => wrap(async () => (await repo.list(domain)).rates.map(toRateRow)),

    // Giai đoạn được phép trùng / chồng nhau nên không kiểm tra với danh sách đang có
    createRate: async (domain, form) => {
      const err = validateRateForm(form)
      if (err) throw new Error(err)
      return await wrap(() => repo.create(domain, form))
    },

    deleteRate: (domain, id) => wrap(() => repo.remove(domain, id)),
  }
}
