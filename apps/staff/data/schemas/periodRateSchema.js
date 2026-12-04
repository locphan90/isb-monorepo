// Khai báo chung cho các form "giá theo giai đoạn" trong menu Setting: Corporate Rate và License Fee.
// Hai form cùng cấu trúc (Rate Type, Rate, Valid From, Valid Thru), chỉ khác danh sách Rate Type, cat và menu.
// Lưu trong tbl_misc, mỗi dòng là một giai đoạn (xem sql/20261118_period_rates.sql).
// File này dùng cả ở trình duyệt lẫn server nên không import gì từ Vue/Nuxt.

export const PERIOD_RATE_BUTTONS = { SAVE: 'save', DELETE: 'delete' }
export const PERIOD_RATE_MAX_AMOUNT = 1e12

export const PERIOD_RATE_KINDS = {
  corporateRate: {
    cat: 'CORP_RATE', // tbl_misc.cat
    menuKey: 'setting-corporate-rate', // khớp key trong config/menu.js
    apiBase: 'corporate-rate', // /api/corporate-rate/*
    itemLabel: 'Corporate rate',
    rateTypes: ['PSO', 'Talent', '50', '70', '100'],
  },
  licenseFee: {
    cat: 'LICENSE_FEE',
    menuKey: 'setting-license-fee',
    apiBase: 'license-fee',
    itemLabel: 'License fee',
    rateTypes: ['S1', 'S2'],
  },
}

export const emptyPeriodRateForm = () => ({
  rateType: null,
  rate: null,
  validFrom: '',
  validThru: '',
})
