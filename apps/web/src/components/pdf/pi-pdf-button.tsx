'use client';

import { useState } from 'react';
import { pdf } from '@react-pdf/renderer';
import { Button } from '@solto/ui';
import type { PIDocumentDetail } from '@solto/shared';
import { PIPdf } from './pi-pdf';

interface PIPdfButtonProps {
    pi: PIDocumentDetail;
}

export function PIPdfButton({ pi }: PIPdfButtonProps) {
    const [loading, setLoading] = useState(false);

    async function handleDownload() {
        setLoading(true);
        try {
            const blob = await pdf(<PIPdf pi={pi} />).toBlob();
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `${pi.pi_number}.pdf`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
        } finally {
            setLoading(false);
        }
    }

    return (
        <Button variant="outline" size="sm" onClick={handleDownload} disabled={loading}>
            {loading ? 'PDF 생성 중...' : 'PI PDF 다운로드'}
        </Button>
    );
}
