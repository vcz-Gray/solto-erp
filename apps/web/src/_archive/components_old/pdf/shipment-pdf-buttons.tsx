'use client';

import { useState } from 'react';
import { pdf } from '@react-pdf/renderer';
import { Button } from '@solto/ui';
import type { ShipmentDetail } from '@solto/shared';
import { CIPdf } from './ci-pdf';
import { PLPdf } from './pl-pdf';
import { TransactionStatementPdf } from './transaction-statement-pdf';

interface ShipmentPdfButtonsProps {
    shipment: ShipmentDetail;
}

async function downloadPdf(doc: React.ReactElement, filename: string) {
    const blob = await pdf(doc).toBlob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}

export function ShipmentPdfButtons({ shipment }: ShipmentPdfButtonsProps) {
    const [loadingCI, setLoadingCI] = useState(false);
    const [loadingPL, setLoadingPL] = useState(false);
    const [loadingBoth, setLoadingBoth] = useState(false);
    const [loadingTS, setLoadingTS] = useState(false);

    const invoiceNo = shipment.invoice_number || 'shipment';

    async function handleDownloadCI() {
        setLoadingCI(true);
        try {
            await downloadPdf(<CIPdf shipment={shipment} />, `CI_${invoiceNo}.pdf`);
        } finally {
            setLoadingCI(false);
        }
    }

    async function handleDownloadPL() {
        setLoadingPL(true);
        try {
            await downloadPdf(<PLPdf shipment={shipment} />, `PL_${invoiceNo}.pdf`);
        } finally {
            setLoadingPL(false);
        }
    }

    async function handleDownloadBoth() {
        setLoadingBoth(true);
        try {
            await downloadPdf(<CIPdf shipment={shipment} />, `CI_${invoiceNo}.pdf`);
            await downloadPdf(<PLPdf shipment={shipment} />, `PL_${invoiceNo}.pdf`);
        } finally {
            setLoadingBoth(false);
        }
    }

    async function handleDownloadTS() {
        setLoadingTS(true);
        try {
            await downloadPdf(
                <TransactionStatementPdf shipment={shipment} />,
                `거래명세표_${invoiceNo}.pdf`,
            );
        } finally {
            setLoadingTS(false);
        }
    }

    // 국내 출고: 거래명세표
    if (shipment.shipment_type === 'DOMESTIC') {
        return (
            <Button variant="outline" size="sm" onClick={handleDownloadTS} disabled={loadingTS}>
                {loadingTS ? '생성 중...' : '거래명세표 다운로드'}
            </Button>
        );
    }

    // SAMPLE 출고: CI/PL 없음
    if (shipment.shipment_type === 'SAMPLE') return null;

    // 수출 출고: CI + PL
    return (
        <div className="flex items-center gap-2">
            <Button
                variant="outline"
                size="sm"
                onClick={handleDownloadCI}
                disabled={loadingCI || loadingBoth}
            >
                {loadingCI ? '생성 중...' : 'CI 다운로드'}
            </Button>
            <Button
                variant="outline"
                size="sm"
                onClick={handleDownloadPL}
                disabled={loadingPL || loadingBoth}
            >
                {loadingPL ? '생성 중...' : 'PL 다운로드'}
            </Button>
            <Button size="sm" onClick={handleDownloadBoth} disabled={loadingBoth}>
                {loadingBoth ? '생성 중...' : 'CI + PL 다운로드'}
            </Button>
        </div>
    );
}
