/**
 * 이미지 비교 유틸 — Canvas API 기반 (브라우저 전용)
 * 요구사항 7: 도안 변경점 하이라이트
 */

import type { CompareResult } from '@solto/shared';

const DIFF_THRESHOLD = 30;

function loadImage(src: string): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => resolve(img);
        img.onerror = reject;
        img.src = src;
    });
}

export async function compareImages(imageAUrl: string, imageBUrl: string): Promise<CompareResult> {
    const [imgA, imgB] = await Promise.all([loadImage(imageAUrl), loadImage(imageBUrl)]);

    const width = Math.min(imgA.width, imgB.width);
    const height = Math.min(imgA.height, imgB.height);

    // Canvas A
    const canvasA = document.createElement('canvas');
    canvasA.width = width;
    canvasA.height = height;
    const ctxA = canvasA.getContext('2d')!;
    ctxA.drawImage(imgA, 0, 0, width, height);
    const dataA = ctxA.getImageData(0, 0, width, height);

    // Canvas B
    const canvasB = document.createElement('canvas');
    canvasB.width = width;
    canvasB.height = height;
    const ctxB = canvasB.getContext('2d')!;
    ctxB.drawImage(imgB, 0, 0, width, height);
    const dataB = ctxB.getImageData(0, 0, width, height);

    // Diff canvas
    const diffCanvas = document.createElement('canvas');
    diffCanvas.width = width;
    diffCanvas.height = height;
    const ctxDiff = diffCanvas.getContext('2d')!;
    const diffData = ctxDiff.createImageData(width, height);

    // Overlay canvas (original + red highlights)
    const overlayCanvas = document.createElement('canvas');
    overlayCanvas.width = width;
    overlayCanvas.height = height;
    const ctxOverlay = overlayCanvas.getContext('2d')!;
    ctxOverlay.drawImage(imgA, 0, 0, width, height);
    const overlayData = ctxOverlay.getImageData(0, 0, width, height);

    let diffPixels = 0;
    const totalPixels = width * height;
    const visited = new Uint8Array(totalPixels);
    const isDiff = new Uint8Array(totalPixels);

    for (let i = 0; i < totalPixels; i++) {
        const idx = i * 4;
        const dr = Math.abs(dataA.data[idx]! - dataB.data[idx]!);
        const dg = Math.abs(dataA.data[idx + 1]! - dataB.data[idx + 1]!);
        const db = Math.abs(dataA.data[idx + 2]! - dataB.data[idx + 2]!);

        if (dr > DIFF_THRESHOLD || dg > DIFF_THRESHOLD || db > DIFF_THRESHOLD) {
            diffPixels++;
            isDiff[i] = 1;
            // Red diff pixel
            diffData.data[idx] = 255;
            diffData.data[idx + 1] = 0;
            diffData.data[idx + 2] = 0;
            diffData.data[idx + 3] = 255;
            // Red overlay (semi-transparent)
            overlayData.data[idx] = 255;
            overlayData.data[idx + 1] = 0;
            overlayData.data[idx + 2] = 0;
            overlayData.data[idx + 3] = 160;
        } else {
            diffData.data[idx] = 0;
            diffData.data[idx + 1] = 0;
            diffData.data[idx + 2] = 0;
            diffData.data[idx + 3] = 30;
        }
    }

    // Connected component analysis for region count
    let changedRegions = 0;
    const dx = [-1, 0, 1, 0];
    const dy = [0, -1, 0, 1];

    for (let i = 0; i < totalPixels; i++) {
        if (isDiff[i] && !visited[i]) {
            changedRegions++;
            const stack = [i];
            while (stack.length > 0) {
                const cur = stack.pop()!;
                if (visited[cur]) continue;
                visited[cur] = 1;
                const cx = cur % width;
                const cy = Math.floor(cur / width);
                for (let d = 0; d < 4; d++) {
                    const nx = cx + dx[d]!;
                    const ny = cy + dy[d]!;
                    if (nx >= 0 && nx < width && ny >= 0 && ny < height) {
                        const ni = ny * width + nx;
                        if (isDiff[ni] && !visited[ni]) stack.push(ni);
                    }
                }
            }
        }
    }

    ctxDiff.putImageData(diffData, 0, 0);
    ctxOverlay.putImageData(overlayData, 0, 0);

    return {
        diffPercentage: Math.round((diffPixels / totalPixels) * 10000) / 100,
        changedRegions,
        overlayDataUrl: overlayCanvas.toDataURL('image/png'),
        diffDataUrl: diffCanvas.toDataURL('image/png'),
    };
}
