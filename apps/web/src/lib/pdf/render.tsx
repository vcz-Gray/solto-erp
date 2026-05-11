import 'server-only';
import path from 'node:path';
import { Font, renderToBuffer } from '@react-pdf/renderer';
import { BookingPdfDocument, type BookingPdfData } from '@/lib/pdf/booking-template';
import { PackingListPdfDocument, type PackingPdfData } from '@/lib/pdf/packing-list-template';
import { BsPdfDocument, type BsPdfData } from '@/lib/pdf/bs-template';
import { PiPdfDocument, type PiPdfData } from '@/lib/pdf/pi-template';
import { StpoPdfDocument, type StpoPdfData } from '@/lib/pdf/stpo-template';
import { InvoicePdfDocument, type InvoicePdfData } from '@/lib/pdf/invoice-template';
import { getLabelDocument, type LabelData } from '@/lib/pdf/label-templates';

let fontsRegistered = false;
function ensureFontsRegistered() {
    if (fontsRegistered) return;
    const root = process.cwd();
    Font.register({
        family: 'NotoSansKR',
        fonts: [
            { src: path.join(root, 'public/fonts/NotoSansKR-Regular.ttf') },
            { src: path.join(root, 'public/fonts/NotoSansKR-Bold.ttf'), fontWeight: 'bold' },
        ],
    });
    Font.registerHyphenationCallback((word) => [word]);
    fontsRegistered = true;
}

export async function renderPiPdf(data: PiPdfData): Promise<Buffer> {
    ensureFontsRegistered();
    return renderToBuffer(<PiPdfDocument data={data} />);
}

export async function renderStpoPdf(data: StpoPdfData): Promise<Buffer> {
    ensureFontsRegistered();
    return renderToBuffer(<StpoPdfDocument data={data} />);
}

export async function renderInvoicePdf(data: InvoicePdfData): Promise<Buffer> {
    ensureFontsRegistered();
    return renderToBuffer(<InvoicePdfDocument data={data} />);
}

export async function renderBookingPdf(data: BookingPdfData): Promise<Buffer> {
    ensureFontsRegistered();
    return renderToBuffer(<BookingPdfDocument data={data} />);
}

export async function renderPackingListPdf(data: PackingPdfData): Promise<Buffer> {
    ensureFontsRegistered();
    return renderToBuffer(<PackingListPdfDocument data={data} />);
}

export async function renderBsPdf(data: BsPdfData): Promise<Buffer> {
    ensureFontsRegistered();
    return renderToBuffer(<BsPdfDocument data={data} />);
}

export async function renderLabelPdf(
    template: 'MK' | 'COACH' | 'KS' | 'COACH_SUBMISSION',
    data: LabelData,
): Promise<Buffer> {
    ensureFontsRegistered();
    return renderToBuffer(getLabelDocument(template, data));
}
