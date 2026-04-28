/**
 * PDF 렌더링 헬퍼 (서버 전용)
 * @react-pdf/renderer를 사용해 React 컴포넌트 → Buffer
 */

import 'server-only'
import { renderToBuffer } from '@react-pdf/renderer'
import { PiPdfDocument, type PiPdfData } from './pi-template'

export async function renderPiPdf(data: PiPdfData): Promise<Buffer> {
  return renderToBuffer(<PiPdfDocument data={data} />)
}
