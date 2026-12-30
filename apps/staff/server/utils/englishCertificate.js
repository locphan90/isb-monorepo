// Tìm "English Certificate.pdf" trong folder Drive của sinh viên và đọc nội dung bằng Gemini (Vertex AI)
import { google } from 'googleapis'
import { GoogleGenAI } from '@google/genai'
import { domainFolders } from '#core/config/domains'
import { EXTRACTION_PROMPT, GEMINI_SCHEMA, KNOWN_TESTS } from './certificate'

export const CERT_MAX_BYTES = 4_400_000 // chỉ cho file upload: giới hạn body của Vercel là 4.5MB
const DRIVE_MAX_BYTES = 15_000_000 // file đọc thẳng từ Drive không đi qua giới hạn đó
const fail = (statusCode, statusMessage) => { throw createError({ statusCode, statusMessage }) }
const credentials = (raw, name) => {
  try {
    const c = typeof raw === 'string' ? JSON.parse(raw) : raw
    return { client_email: c.client_email, private_key: c.private_key.replace(/\\n/g, '\n'), project_id: c.project_id }
  } catch {
    console.error(`[english] ${name} is missing or not valid JSON`)
    return fail(500, 'SERVER_CONFIG_ERROR')
  }
}

// Dùng lại client giữa các lần gọi để không phải xin token Google mỗi lần
let driveClient
let driveAuth
const drive = (event) => {
  if (driveClient) return driveClient
  const c = credentials(useRuntimeConfig(event).googleServiceAccountJson || process.env.GOOGLE_SERVICE_ACCOUNT_JSON, 'GOOGLE_SERVICE_ACCOUNT_JSON')
  driveAuth = new google.auth.GoogleAuth({ credentials: c, scopes: ['https://www.googleapis.com/auth/drive'] })
  return driveClient = google.drive({ version: 'v3', auth: driveAuth })
}
const list = async (api, q, fields = 'files(id,name,size,parents,modifiedTime,thumbnailLink)') =>
  (await api.files.list({ q: `${q} and trashed = false`, fields, orderBy: 'modifiedTime desc', pageSize: 50, supportsAllDrives: true, includeItemsFromAllDrives: true })).data.files || []
const quote = (s) => `'${String(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`

// Folder của sinh viên: GDoc trong objProfile; chỉ khi ở đó không có file mới tìm thêm
// <StudentDoc>/<năm>/<MSSV>_<tên> (tốn thêm 2 truy vấn Drive)
async function* studentFolderIds(api, student) {
  const gdoc = String(student.obj_json?.objProfile?.GDoc || '').trim()
  const fromGDoc = /(?:folders\/|[?&]id=)([A-Za-z0-9_-]{10,})/.exec(gdoc)?.[1] || (/^[A-Za-z0-9_-]{10,}$/.test(gdoc) ? gdoc : '')
  if (fromGDoc) yield fromGDoc
  const root = domainFolders[student.domain]?.StudentDoc
  if (!root) return
  const folder = "mimeType = 'application/vnd.google-apps.folder'"
  const [years, own] = await Promise.all([
    list(api, `${quote(root)} in parents and ${folder}`),
    list(api, `name contains ${quote(`${student.mssv}_`)} and ${folder}`),
  ])
  const yearIds = new Set(years.map((f) => f.id))
  yield* own.filter((f) => f.name.startsWith(`${student.mssv}_`) && f.parents?.some((p) => yearIds.has(p))).map((f) => f.id)
}

// Tên trên Drive có thể có hoặc không có đuôi ("English Certificate" / "English Certificate.pdf")
export const certificateRank = (name, mssv) => {
  const key = String(name || '').toLowerCase().replace(/\.pdf$/, '').replace(/[\s_]+/g, ' ').trim()
  if (key === 'english certificate') return 0
  return key === `${String(mssv).toLowerCase()} engcert` ? 1 : -1
}

// Ảnh xem trước trang 1 mà Drive dựng sẵn (vài trăm KB, thay vì tải cả file scan vài MB).
// Không lấy được thì trả null để đọc file gốc.
const drivePreview = async (file) => {
  if (!file.thumbnailLink) return null
  try {
    const started = Date.now()
    const res = await fetch(file.thumbnailLink.replace(/=s\d+$/, '=s2000'), {
      headers: { Authorization: `Bearer ${await driveAuth.getAccessToken()}` },
      signal: AbortSignal.timeout(8000),
    })
    const mimeType = String(res.headers.get('content-type') || '').split(';')[0]
    if (!res.ok || !mimeType.startsWith('image/')) return null
    const buffer = Buffer.from(await res.arrayBuffer())
    console.info(`[english] drive preview ${Date.now() - started} ms, ${Math.round(buffer.length / 1000)} KB`)
    return { buffer, mimeType }
  } catch (e) {
    console.warn('[english] preview failed:', e.message)
    return null
  }
}

// Tải cả file gốc (chỉ khi ảnh xem trước không đủ để đọc)
const driveDownload = async (api, fileId) => {
  const started = Date.now()
  try {
    const res = await api.files.get({ fileId, alt: 'media', supportsAllDrives: true }, { responseType: 'arraybuffer' })
    console.info(`[english] drive download ${Date.now() - started} ms`)
    return Buffer.from(res.data)
  } catch (e) {
    console.error('[english] Drive download failed:', e.message)
    return fail(502, 'DRIVE_ERROR')
  }
}

// => { fileName, preview, load() } hoặc { reason: 'NO_FOLDER' | 'NOT_FOUND' | 'DRIVE_ERROR' }
export const findDriveCertificate = async (event, student) => {
  try {
    const api = drive(event)
    const started = Date.now()
    let first = ''
    for await (const folder of studentFolderIds(api, student)) {
      first ||= folder
      const files = await list(api, `${quote(folder)} in parents and mimeType = 'application/pdf'`)
      const [file] = files.filter((f) => certificateRank(f.name, student.mssv) >= 0)
        .sort((a, b) => certificateRank(a.name, student.mssv) - certificateRank(b.name, student.mssv))
      if (!file) continue
      if (Number(file.size) > DRIVE_MAX_BYTES) fail(400, 'FILE_TOO_LARGE')
      console.info(`[english] drive search ${Date.now() - started} ms`)
      return { fileName: file.name, preview: await drivePreview(file), load: () => driveDownload(api, file.id) }
    }
    if (!first) return { reason: 'NO_FOLDER' }
    await api.files.get({ fileId: first, fields: 'id', supportsAllDrives: true })
    return { reason: 'NOT_FOUND' }
  } catch (e) {
    if (e.statusCode) throw e
    // Không chặn người dùng: chọn file từ máy vẫn được
    console.error('[english] Drive read failed:', e.message)
    return { reason: 'DRIVE_ERROR' }
  }
}

let geminiClient
const gemini = () => {
  if (geminiClient) return geminiClient
  const c = credentials(process.env.GCP_SERVICE_ACCOUNT_KEY, 'GCP_SERVICE_ACCOUNT_KEY')
  return geminiClient = new GoogleGenAI({
    vertexai: true, project: process.env.GCP_PROJECT_ID || c.project_id, location: 'asia-southeast1',
    googleAuthOptions: { credentials: c, scopes: ['https://www.googleapis.com/auth/cloud-platform'] },
  })
}

export const readCertificate = async (buffer, mimeType = 'application/pdf') => {
  const ai = gemini()
  const schema = {
    ...GEMINI_SCHEMA,
    properties: {
      ...GEMINI_SCHEMA.properties,
      is_english_certificate: { type: 'boolean', description: 'False if the document is not an English-language certificate or test report.' },
      test_name: { type: 'string', enum: [...KNOWN_TESTS, 'VSTEP', 'VEPT', 'Other'] },
    },
    required: [...GEMINI_SCHEMA.required, 'is_english_certificate'],
  }
  try {
    const started = Date.now()
    const res = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: [{ role: 'user', parts: [
        { inlineData: { data: buffer.toString('base64'), mimeType } },
        { text: `${EXTRACTION_PROMPT} If the document is not an English certificate, set is_english_certificate to false and leave the other values empty.` },
      ] }],
      config: { responseMimeType: 'application/json', responseSchema: schema, maxOutputTokens: 2048, thinkingConfig: { thinkingBudget: 0 } },
    })
    console.info(`[english] gemini ${Date.now() - started} ms, file ${(buffer.length / 1e6).toFixed(1)} MB`)
    return JSON.parse(res.text)
  } catch (e) {
    console.error('[english] Gemini failed:', e.message)
    return fail(502, 'READ_FAILED')
  }
}
