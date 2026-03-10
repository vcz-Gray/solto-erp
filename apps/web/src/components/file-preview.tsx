'use client';

import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@solto/ui/components/ui/dialog';
import { Button } from '@solto/ui/components/ui/button';
import {
    ZoomIn,
    ZoomOut,
    RotateCw,
    Download,
    FileText,
    Image as ImageIcon,
    Table,
} from 'lucide-react';
import { createClient } from '@solto/supabase/client';

interface FilePreviewProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    storagePath: string;
    fileName: string;
    mimeType?: string;
    bucket?: string;
}

export function FilePreview({
    open,
    onOpenChange,
    storagePath,
    fileName,
    mimeType,
    bucket = 'solto-files',
}: FilePreviewProps) {
    const [url, setUrl] = useState<string | null>(null);
    const [zoom, setZoom] = useState(100);
    const [rotation, setRotation] = useState(0);
    const supabase = createClient();
    const isImage = mimeType?.startsWith('image/') || /\.(jpg|jpeg|png|gif|webp)$/i.test(fileName);
    const isPdf = mimeType === 'application/pdf' || fileName.toLowerCase().endsWith('.pdf');
    const isExcel = /\.(xls|xlsx|xlsm|csv)$/i.test(fileName);

    useEffect(() => {
        if (!open || !storagePath) return;
        const { data } = supabase.storage.from(bucket).getPublicUrl(storagePath);
        setUrl(data.publicUrl);
        setZoom(100);
        setRotation(0);
    }, [open, storagePath, bucket, supabase.storage]);

    const handleDownload = async () => {
        const { data } = await supabase.storage.from(bucket).download(storagePath);
        if (data) {
            const a = document.createElement('a');
            a.href = URL.createObjectURL(data);
            a.download = fileName;
            a.click();
            URL.revokeObjectURL(a.href);
        }
    };

    const getIcon = () => {
        if (isImage) return <ImageIcon className="h-12 w-12 text-muted-foreground" />;
        if (isPdf) return <FileText className="h-12 w-12 text-muted-foreground" />;
        if (isExcel) return <Table className="h-12 w-12 text-muted-foreground" />;
        return <FileText className="h-12 w-12 text-muted-foreground" />;
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-4xl max-h-[90vh]">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2 text-sm">
                        {getIcon()}
                        <span className="truncate">{fileName}</span>
                    </DialogTitle>
                </DialogHeader>
                <div className="flex items-center gap-2 border-b pb-2">
                    {isImage && (
                        <>
                            <Button
                                variant="outline"
                                size="icon"
                                className="h-8 w-8"
                                onClick={() => setZoom((z) => Math.max(25, z - 25))}
                            >
                                <ZoomOut className="h-4 w-4" />
                            </Button>
                            <span className="text-xs w-12 text-center">{zoom}%</span>
                            <Button
                                variant="outline"
                                size="icon"
                                className="h-8 w-8"
                                onClick={() => setZoom((z) => Math.min(300, z + 25))}
                            >
                                <ZoomIn className="h-4 w-4" />
                            </Button>
                            <Button
                                variant="outline"
                                size="icon"
                                className="h-8 w-8"
                                onClick={() => setRotation((r) => (r + 90) % 360)}
                            >
                                <RotateCw className="h-4 w-4" />
                            </Button>
                        </>
                    )}
                    <div className="flex-1" />
                    <Button variant="outline" size="sm" onClick={handleDownload}>
                        <Download className="h-4 w-4 mr-1" /> 다운로드
                    </Button>
                </div>
                <div className="overflow-auto max-h-[60vh] flex items-center justify-center bg-muted/30 rounded">
                    {!url ? (
                        <p className="text-muted-foreground p-8">로딩 중...</p>
                    ) : isImage ? (
                        <img
                            src={url}
                            alt={fileName}
                            style={{
                                transform: `scale(${zoom / 100}) rotate(${rotation}deg)`,
                                transition: 'transform 0.2s',
                            }}
                            className="max-w-full"
                        />
                    ) : isPdf ? (
                        <iframe src={url} className="w-full h-[60vh] border-0" title={fileName} />
                    ) : (
                        <div className="p-8 text-center">
                            {getIcon()}
                            <p className="mt-2 text-sm text-muted-foreground">
                                미리보기를 지원하지 않는 파일 형식입니다
                            </p>
                            <Button
                                variant="outline"
                                size="sm"
                                className="mt-2"
                                onClick={handleDownload}
                            >
                                <Download className="h-4 w-4 mr-1" /> 다운로드
                            </Button>
                        </div>
                    )}
                </div>
            </DialogContent>
        </Dialog>
    );
}
