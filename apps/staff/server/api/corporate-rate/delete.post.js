// Xóa mềm Corporate Rate. body: { domain, id }
import { PERIOD_RATE_KINDS } from '~/data/schemas/periodRateSchema'

export default defineEventHandler((event) => deletePeriodRate(event, PERIOD_RATE_KINDS.corporateRate))
