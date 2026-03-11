#!/usr/bin/env node
/**
 * Fix VirtualDataTable inside Card components.
 * When VirtualDataTable is inside a Card > CardContent, we need:
 * - Card: add flex-1 min-h-0 flex flex-col
 * - CardContent: add flex-1 min-h-0 overflow-hidden
 * - Remove the inner flex-1 min-h-0 wrapper div that was added by the previous script
 */
import fs from 'fs';

const files = [
    'apps/web/src/app/admin/settings/handoff-rules/page.tsx',
    'apps/web/src/app/admin/settings/schedulers/page.tsx',
    'apps/web/src/app/allocation/factory-orders/page.tsx',
    'apps/web/src/app/allocation/history/page.tsx',
    'apps/web/src/app/allocation/manual/page.tsx',
    'apps/web/src/app/allocation/page.tsx',
    'apps/web/src/app/anomaly/detail/page.tsx',
    'apps/web/src/app/anomaly/price/page.tsx',
    'apps/web/src/app/ap/overdue-dashboard/page.tsx',
    'apps/web/src/app/ap/overdue/page.tsx',
    'apps/web/src/app/ap/report/page.tsx',
    'apps/web/src/app/ap/summary/page.tsx',
    'apps/web/src/app/bs/[id]/page.tsx',
    'apps/web/src/app/bs/report/page.tsx',
    'apps/web/src/app/dev/[id]/page.tsx',
    'apps/web/src/app/dev/import/page.tsx',
    'apps/web/src/app/dev/production/toggle/page.tsx',
    'apps/web/src/app/email/classify/page.tsx',
    'apps/web/src/app/email/page.tsx',
    'apps/web/src/app/email/rules/page.tsx',
    'apps/web/src/app/email/search/page.tsx',
    'apps/web/src/app/files/search/page.tsx',
    'apps/web/src/app/inventory/page.tsx',
    'apps/web/src/app/notifications/settings/page.tsx',
    'apps/web/src/app/pi/[id]/page.tsx',
    'apps/web/src/app/pi/logs/page.tsx',
    'apps/web/src/app/po/[id]/normalization/page.tsx',
    'apps/web/src/app/production/page.tsx',
    'apps/web/src/app/projection/compare/page.tsx',
    'apps/web/src/app/projection/input/page.tsx',
    'apps/web/src/app/projection/page.tsx',
    'apps/web/src/app/shipment/[id]/factory-data/page.tsx',
    'apps/web/src/app/shipment/[id]/page.tsx',
    'apps/web/src/app/shipment/dashboard/page.tsx',
    'apps/web/src/app/shipment/history/page.tsx',
    'apps/web/src/app/shipment/new/page.tsx',
    'apps/web/src/app/tests/history/page.tsx',
    'apps/web/src/app/tests/upload/page.tsx',
    'apps/web/src/app/transfer/groups/page.tsx',
    'apps/web/src/app/transfer/page.tsx',
    'apps/web/src/app/transfer/workflow/page.tsx',
];

// Special cases where VirtualDataTable is NOT in Card (skip these)
// bs/page.tsx has Card for filters but VirtualDataTable is outside
// ai/page.tsx is special

let modified = 0;

for (const filePath of files) {
    let content = fs.readFileSync(filePath, 'utf-8');
    const original = content;

    const lines = content.split('\n');
    const newLines = [];

    for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        const trimmed = line.trim();

        // Find pattern: <div className="flex-1 min-h-0"> followed by <VirtualDataTable
        if (trimmed === '<div className="flex-1 min-h-0">') {
            // Check if next non-empty line is VirtualDataTable
            let nextIdx = i + 1;
            while (nextIdx < lines.length && lines[nextIdx].trim() === '') nextIdx++;

            if (nextIdx < lines.length && lines[nextIdx].trim().startsWith('<VirtualDataTable')) {
                // Check if this is inside a CardContent by looking back
                let insideCard = false;
                for (let j = i - 1; j >= Math.max(0, i - 5); j--) {
                    if (lines[j].trim().includes('CardContent')) {
                        insideCard = true;
                        break;
                    }
                }

                if (insideCard) {
                    // Skip this wrapper div - don't add it
                    // Find the matching </div> after VirtualDataTable
                    let depth = 1;
                    let k = i + 1;
                    while (k < lines.length && depth > 0) {
                        const kTrimmed = lines[k].trim();
                        // Count opening divs
                        const opens = (kTrimmed.match(/<div\b/g) || []).length;
                        const closes = (kTrimmed.match(/<\/div>/g) || []).length;
                        depth += opens - closes;
                        if (depth <= 0) {
                            // This is the closing </div> of our wrapper - skip it
                            // But first, add all lines between i+1 and k-1 (the VirtualDataTable content)
                            // with reduced indentation
                            for (let m = i + 1; m < k; m++) {
                                // Remove 4 spaces of indentation
                                const mLine = lines[m];
                                if (mLine.startsWith('    ')) {
                                    // Check if the content was indented by the wrapper
                                    const wrapperIndent = line.match(/^(\s*)/)[1];
                                    const innerIndent = wrapperIndent + '    ';
                                    if (mLine.startsWith(innerIndent)) {
                                        newLines.push(wrapperIndent + mLine.slice(innerIndent.length));
                                    } else {
                                        newLines.push(mLine);
                                    }
                                } else {
                                    newLines.push(mLine);
                                }
                            }
                            i = k; // Skip to after closing </div>
                            break;
                        }
                        k++;
                    }
                    continue;
                }
            }
        }

        newLines.push(line);
    }

    content = newLines.join('\n');

    // Now find Card that contains VirtualDataTable and add flex classes
    // Pattern: <Card> ... <CardContent ...> ... <VirtualDataTable
    // We need to find the Card that directly contains VirtualDataTable

    const cardLines = content.split('\n');
    const result = [];

    // First pass: find which lines have VirtualDataTable
    const vtLines = new Set();
    for (let i = 0; i < cardLines.length; i++) {
        if (cardLines[i].trim().startsWith('<VirtualDataTable')) {
            vtLines.add(i);
        }
    }

    // For each VirtualDataTable, find its parent Card and CardContent
    for (const vtLine of vtLines) {
        // Look backwards for CardContent
        for (let j = vtLine - 1; j >= Math.max(0, vtLine - 10); j--) {
            const t = cardLines[j].trim();
            if (t.startsWith('<CardContent')) {
                // Add flex-1 min-h-0 to this CardContent
                if (!cardLines[j].includes('flex-1')) {
                    if (cardLines[j].includes('className="')) {
                        cardLines[j] = cardLines[j].replace('className="', 'className="flex-1 min-h-0 ');
                    } else if (cardLines[j].includes("className='")) {
                        cardLines[j] = cardLines[j].replace("className='", "className='flex-1 min-h-0 ");
                    } else {
                        // No className, add one
                        cardLines[j] = cardLines[j].replace('<CardContent', '<CardContent className="flex-1 min-h-0"');
                    }
                }

                // Now look for parent Card
                for (let k = j - 1; k >= Math.max(0, j - 5); k--) {
                    const ct = cardLines[k].trim();
                    if (ct.startsWith('<Card>') || ct.startsWith('<Card ')) {
                        if (!cardLines[k].includes('flex-1')) {
                            if (cardLines[k].includes('className="')) {
                                cardLines[k] = cardLines[k].replace('className="', 'className="flex-1 min-h-0 flex flex-col ');
                            } else {
                                cardLines[k] = cardLines[k].replace('<Card>', '<Card className="flex-1 min-h-0 flex flex-col">');
                                cardLines[k] = cardLines[k].replace(/<Card(\s)/, '<Card className="flex-1 min-h-0 flex flex-col"$1');
                            }
                        }
                        break;
                    }
                }
                break;
            }
        }
    }

    content = cardLines.join('\n');

    if (content !== original) {
        fs.writeFileSync(filePath, content, 'utf-8');
        console.log(`MODIFIED: ${filePath}`);
        modified++;
    } else {
        console.log(`SKIP: ${filePath}`);
    }
}

console.log(`\nDone! Modified: ${modified}`);
