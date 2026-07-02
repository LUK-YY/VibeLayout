import { NextRequest, NextResponse } from 'next/server'
import mammoth from 'mammoth'
import path from 'path'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

// Parse PDF using simple text extraction
async function parsePDF(buffer: Buffer): Promise<string> {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const pdfParse = require('pdf-parse')
    const data = await pdfParse(buffer)
    return data.text || ''
  } catch (e) {
    console.error('PDF parse error:', e)
    return buffer.toString('utf-8')
  }
}

// Parse DOCX
async function parseDOCX(buffer: Buffer): Promise<string> {
  const result = await mammoth.extractRawText({ buffer })
  return result.value || ''
}

// Parse DOC (simple fallback - try as text)
async function parseDOC(buffer: Buffer): Promise<string> {
  // Try DOCX parser first (some .doc are actually .docx)
  try {
    return await parseDOCX(buffer)
  } catch {
    return buffer.toString('utf-8').replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, '')
  }
}

// Parse TXT
function parseTXT(buffer: Buffer): string {
  return buffer.toString('utf-8')
}

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData()
    const file = formData.get('file') as File

    if (!file) {
      return NextResponse.json({ error: 'No file uploaded' }, { status: 400 })
    }

    const buffer = Buffer.from(await file.arrayBuffer())
    const fileName = file.name
    const ext = path.extname(fileName).toLowerCase()

    let text = ''
    switch (ext) {
      case '.txt':
        text = parseTXT(buffer)
        break
      case '.docx':
        text = await parseDOCX(buffer)
        break
      case '.doc':
        text = await parseDOC(buffer)
        break
      case '.pdf':
        text = await parsePDF(buffer)
        break
      default:
        return NextResponse.json(
          { error: `Unsupported file type: ${ext}` },
          { status: 400 }
        )
    }

    // Clean up text
    text = text
      .replace(/\r\n/g, '\n')
      .replace(/\r/g, '\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim()

    return NextResponse.json({
      text,
      filename: fileName,
      type: ext.slice(1),
      size: file.size,
    })
  } catch (error) {
    console.error('Parse doc error:', error)
    return NextResponse.json(
      { error: 'Failed to parse document' },
      { status: 500 }
    )
  }
}
