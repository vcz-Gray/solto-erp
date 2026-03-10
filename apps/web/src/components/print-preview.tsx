'use client';

import { useRef } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@solto/ui/components/ui/dialog';
import { Button } from '@solto/ui/components/ui/button';
import { Printer } from 'lucide-react';

interface PrintPreviewProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    title: string;
    children: React.ReactNode;
}

export function PrintPreview({ open, onOpenChange, title, children }: PrintPreviewProps) {
    const contentRef = useRef<HTMLDivElement>(null);

    const handlePrint = () => {
        const content = contentRef.current;
        if (!content) return;
        const printWindow = window.open('', '_blank');
        if (!printWindow) return;
        printWindow.document.write(`
      <!DOCTYPE html><html><head><title>${title}</title>
      <style>
        @media print { body { margin: 0; } @page { margin: 10mm; } }
        body { font-family: 'Noto Sans KR', sans-serif; font-size: 11px; }
        table { width: 100%; border-collapse: collapse; }
        th, td { border: 1px solid #333; padding: 4px 6px; text-align: left; }
        th { background: #f0f0f0; font-weight: 600; }
        .text-right { text-align: right; }
        .text-center { text-align: center; }
        h1 { font-size: 16px; margin-bottom: 8px; }
        h2 { font-size: 13px; margin-bottom: 4px; }
        .header-info { display: flex; justify-content: space-between; margin-bottom: 12px; }
        .total-row { font-weight: bold; background: #f5f5f5; }
      </style></head><body>${content.innerHTML}</body></html>
    `);
        printWindow.document.close();
        printWindow.print();
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-4xl max-h-[90vh] overflow-auto">
                <DialogHeader>
                    <DialogTitle className="flex items-center justify-between">
                        <span>{title}</span>
                        <Button onClick={handlePrint} size="sm">
                            <Printer className="h-4 w-4 mr-1" /> 인쇄
                        </Button>
                    </DialogTitle>
                </DialogHeader>
                <div ref={contentRef} className="print-content text-sm">
                    {children}
                </div>
            </DialogContent>
        </Dialog>
    );
}
