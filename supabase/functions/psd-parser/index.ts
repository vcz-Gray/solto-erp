import 'https://esm.sh/@supabase/functions-js/edge-runtime.d.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SUPABASE_SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

interface PSDParserRequest {
    file_path: string;
    transfer_paper_id?: string;
}

interface PSDMetadata {
    width: number;
    height: number;
    channels: number;
    color_mode: string;
    layer_count: number;
    layers: Array<{
        name: string;
        visible: boolean;
        opacity: number;
        blend_mode: string;
    }>;
    separation_count: number;
    color_count: number;
    dpi: number;
}

/**
 * PSD 파일 헤더 파싱 (바이너리)
 * PSD 파일 포맷: https://www.adobe.com/devnet-apps/photoshop/fileformatashtml/
 */
function parsePSDHeader(buffer: ArrayBuffer): Partial<PSDMetadata> {
    const view = new DataView(buffer);

    // Signature: "8BPS"
    const sig = String.fromCharCode(
        view.getUint8(0),
        view.getUint8(1),
        view.getUint8(2),
        view.getUint8(3),
    );
    if (sig !== '8BPS') throw new Error('Invalid PSD file');

    const version = view.getUint16(4);
    if (version !== 1 && version !== 2) throw new Error('Unsupported PSD version');

    const channels = view.getUint16(12);
    const height = view.getUint32(14);
    const width = view.getUint32(18);
    const depth = view.getUint16(22);
    const colorMode = view.getUint16(24);

    const colorModeNames: Record<number, string> = {
        0: 'Bitmap',
        1: 'Grayscale',
        2: 'Indexed',
        3: 'RGB',
        4: 'CMYK',
        7: 'Multichannel',
        8: 'Duotone',
        9: 'Lab',
    };

    // 분판 수 추정: CMYK = 4분판, RGB = 3분판, 추가 채널 = 별색
    const baseSeparations = colorMode === 4 ? 4 : colorMode === 3 ? 3 : channels;
    const spotColors = Math.max(0, channels - baseSeparations);
    const separationCount = baseSeparations + spotColors;

    return {
        width,
        height,
        channels,
        color_mode: colorModeNames[colorMode] || `Unknown(${colorMode})`,
        separation_count: separationCount,
        color_count: channels,
        dpi: 72, // 기본값, 실제 DPI는 리소스 섹션에서 파싱 필요
    };
}

Deno.serve(async (req: Request) => {
    try {
        const payload: PSDParserRequest = await req.json();
        const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

        // Storage에서 PSD 파일 다운로드
        const { data: fileData, error: dlError } = await supabase.storage
            .from('solto-files')
            .download(payload.file_path);

        if (dlError || !fileData) {
            return new Response(
                JSON.stringify({ error: '파일 다운로드 실패: ' + (dlError?.message || '') }),
                { status: 400, headers: { 'Content-Type': 'application/json' } },
            );
        }

        const buffer = await fileData.arrayBuffer();
        const metadata = parsePSDHeader(buffer);

        // 전사지 레코드 업데이트
        if (payload.transfer_paper_id && metadata.separation_count) {
            await supabase
                .from('transfer_papers')
                .update({
                    separation_count: metadata.separation_count,
                    color_count: metadata.color_count,
                    psd_metadata: metadata,
                })
                .eq('id', payload.transfer_paper_id);
        }

        return new Response(
            JSON.stringify({
                success: true,
                metadata: {
                    ...metadata,
                    layer_count: 0, // 전체 레이어 파싱은 추가 구현 필요
                    layers: [],
                },
            }),
            { headers: { 'Content-Type': 'application/json' } },
        );
    } catch (error) {
        return new Response(
            JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown' }),
            { status: 500, headers: { 'Content-Type': 'application/json' } },
        );
    }
});
