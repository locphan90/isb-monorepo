// Lớp mỏng gọi repository + transformer cho Corporate Rate / License Fee;
// lỗi được đổi thành Error có câu thông báo để page hiện snackbar
import { periodRateRepository as repo } from '~/data/repositories/periodRateRepository'
import {
  validatePeriodRateForm,
  toPeriodRateRow,
  findPeriodRateOverlap,
  periodRateErrorMessage,
} from '~/data/transformers/periodRateTransformer'

export const usePeriodRate = (kind) => {
  const wrap = async (fn) => {
    try {
      return await fn()
    } catch (e) {
      throw new Error(periodRateErrorMessage(e))
    }
  }

  return {
    fetchRates: (domain) => wrap(async () => (await repo.list(kind, domain)).rates.map(toPeriodRateRow)),

    // existingRows: danh sách đang hiển thị, để báo chồng giai đoạn ngay (server vẫn kiểm tra lại)
    createRate: async (domain, form, existingRows = []) => {
      const err = validatePeriodRateForm(kind, form)
      if (err) throw new Error(err)
      // if (findPeriodRateOverlap(existingRows, form)) throw new Error(periodRateErrorMessage({ message: 'RATE_OVERLAP' }))
      return await wrap(() => repo.create(kind, domain, form))
    },

    deleteRate: (domain, id) => wrap(() => repo.remove(kind, domain, id)),
  }
}
