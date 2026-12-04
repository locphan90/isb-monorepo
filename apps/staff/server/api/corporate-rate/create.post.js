// Thêm Corporate Rate. body: { domain, rateType, rate, validFrom, validThru }. Domain được server xác nhận theo user.
import { PERIOD_RATE_KINDS } from '~/data/schemas/periodRateSchema'

export default defineEventHandler((event) => createPeriodRate(event, PERIOD_RATE_KINDS.corporateRate))
