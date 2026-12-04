// Danh sách Corporate Rate của domain đang chọn (?domain=...). Cần quyền menu Corporate Rate.
import { PERIOD_RATE_KINDS } from '~/data/schemas/periodRateSchema'

export default defineEventHandler((event) => listPeriodRates(event, PERIOD_RATE_KINDS.corporateRate))
