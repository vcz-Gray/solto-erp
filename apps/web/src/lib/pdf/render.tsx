import 'server-only'
import path from 'node:path'
import { Font, renderToBuffer } from '@react-pdf/renderer'
import { PiPdfDocument, type PiPdfData } from '@/lib/pdf/pi-template'
import { StpoPdfDocument, type StpoPdfData } from '@/lib/pdf/stpo-template'
import { InvoicePdfDocument, type InvoicePdfData } from '@/lib/pdf/invoice-template'

let fontsRegistered = false
function ensureFontsRegistered() {
  if (fontsRegistered) return
  const root = process.cwd()
  Font.register({
    family: 'NotoSansKR',
    fonts: [
      { src: path.join(root, 'public/fonts/NotoSansKR-Regular.ttf') },
      { src: path.join(root, 'public/fonts/NotoSansKR-Bold.ttf'), fontWeight: 'bold' },
    ],
  })
  Font.registerHyphenationCallback((word) => [word])
  fontsRegistered = true
}

export async function renderPiPdf(data: PiPdfData): Promise<Buffer> {
  ensureFontsRegistered()
  return renderToBuffer(<PiPdfDocument data={data} />)
}

export async function renderStpoPdf(data: StpoPdfData): Promise<Buffer> {
  ensureFontsRegistered()
  return renderToBuffer(<StpoPdfDocument data={data} />)
}

export async function renderInvoicePdf(data: InvoicePdfData): Promise<Buffer> {
  ensureFontsRegistered()
  return renderToBuffer(<InvoicePdfDocument data={data} />)
}
