// Danh sách License Fee của domain đang chọn (?domain=...). Cần quyền menu License Fee.
import { PERIOD_RATE_KINDS } from '~/data/schemas/periodRateSchema'

export default defineEventHandler((event) => listPeriodRates(event, PERIOD_RATE_KINDS.licenseFee))
