#!/usr/bin/env node
/**
 * Migrate DataTable → VirtualDataTable + fix layout for internal scroll.
 * 
 * Rules:
 * 1. Replace DataTable import with VirtualDataTable from @solto/ui
 * 2. Replace <DataTable with <VirtualDataTable
 * 3. Add h-full flex flex-col to outermost return div, space-y-N → gap-N
 * 4. Wrap VirtualDataTable in <div className="flex-1 min-h-0">
 * 5. If VirtualDataTable is inside Card>CardContent, remove the Card wrapper
 */
import fs from 'fs';
import { execSync } from 'child_process';

// Find files using DataTable from @/components/data-table
const dtFiles = execSync(
    `grep -rl "from '@/components/data-table'" apps/web/src/app --include="*.tsx"`,
    { encoding: 'utf-8' }
).trim().split('\n').filter(Boolean);

// Find files already using VirtualDataTable
const vtFiles = execSync(
    `grep -rl "VirtualDataTable" apps/web/src/app --include="*.tsx"`,
    { encoding: 'utf-8' }
).trim().split('\n').filter(Boolean);

const allFiles = [...new Set([...dtFiles, ...vtFiles])].sort();
console.log(`Processing ${allFiles.length} files (${dtFiles.length} DataTable, ${vtFiles.length} VirtualDataTable)\n`);

let modified = 0;

for (const filePath of allFiles) {
    if (filePath.includes('_components')) continue;

    let content = fs.readFileSync(filePath, 'utf-8');
    const original = content;

    // Step 1: Replace DataTable import
    // Remove: import { DataTable } from '@/components/data-table';
    content = content.replace(
        /import\s*\{\s*DataTable\s*\}\s*from\s*['"]@\/components\/data-table['"];\n?/g,
        ''
    );

    // Add VirtualDataTable import if not already present
    if (!content.includes("VirtualDataTable")) {
        // Add to existing @solto/ui import or create new one
        if (content.includes("from '@solto/ui'")) {
            // Check if there's already a VirtualDataTable import
            // Add to existing import
            content = content.replace(
                /import\s*\{([^}]+)\}\s*from\s*'@solto\/ui'/,
                (match, imports) => {
                    if (imports.includes('VirtualDataTable')) return match;
                    return `import {${imports}, VirtualDataTable } from '@solto/ui'`;
                }
            );
        } else {
            // Add new import after last import
            const lastImportIdx = content.lastIndexOf("import ");
            const lineEnd = content.indexOf('\n', lastImportIdx);
            content = content.slice(0, lineEnd + 1) +
                "import { VirtualDataTable } from '@solto/ui';\n" +
                content.slice(lineEnd + 1);
        }
    }

    // Step 2: Replace <DataTable with <VirtualDataTable
    content = content.replace(/<DataTable\b/g, '<VirtualDataTable');

    // Step 3: Fix outermost return div
    // Match return (\n    <div className="..."
    const returnMatch = content.match(/return\s*\(\s*\n(\s*)<div\s+className="([^"]+)"/);
    if (returnMatch) {
        const indent = returnMatch[1];
        let classes = returnMatch[2];

        // Skip if already has h-full flex flex-col
        if (!classes.includes('h-full flex flex-col')) {
            // Replace space-y-N with gap-N
            classes = classes.replace(/space-y-(\d+)/g, 'gap-$1');
            // Add h-full flex flex-col at the beginning
            classes = `h-full flex flex-col ${classes}`.trim();

            content = content.replace(
                /return\s*\(\s*\n(\s*)<div\s+className="([^"]+)"/,
                `return (\n${indent}<div className="${classes}"`
            );
        }
    }

    // Step 4 & 5: Wrap VirtualDataTable in flex-1 min-h-0 div
    // Also remove Card wrapper if VirtualDataTable is inside Card>CardContent
    const lines = content.split('\n');
    const newLines = [];
    let i = 0;

    while (i < lines.length) {
        const line = lines[i];
        const trimmed = line.trim();
        const lineIndent = line.match(/^(\s*)/)?.[1] || '';

        // Detect VirtualDataTable
        if (trimmed.startsWith('<VirtualDataTable')) {
            // Look back to see if we're inside CardContent
            let insideCardContent = false;
            let cardContentLineIdx = -1;
            let cardLineIdx = -1;

            for (let j = newLines.length - 1; j >= Math.max(0, newLines.length - 8); j--) {
                const prevTrimmed = newLines[j].trim();
                if (prevTrimmed.startsWith('<CardContent') && cardContentLineIdx === -1) {
                    cardContentLineIdx = j;
                }
                if ((prevTrimmed.startsWith('<Card>') || prevTrimmed.startsWith('<Card ')) && cardLineIdx === -1) {
                    cardLineIdx = j;
                    insideCardContent = cardContentLineIdx !== -1;
                    break;
                }
                // If we hit something that's not Card-related, stop
                if (prevTrimmed.startsWith('<div') || prevTrimmed.startsWith('<h1') ||
                    prevTrimmed.startsWith('<h2') || prevTrimmed.startsWith('</div') ||
                    prevTrimmed.startsWith('{') || prevTrimmed === '') {
                    // Could still be inside card, keep looking
                }
            }

            // Find the end of VirtualDataTable (self-closing />)
            let vtEndIdx = i;
            if (trimmed.endsWith('/>')) {
                vtEndIdx = i;
            } else {
                // Multi-line, find closing />
                let k = i + 1;
                while (k < lines.length) {
                    if (lines[k].trim() === '/>' || lines[k].trim().endsWith('/>')) {
                        vtEndIdx = k;
                        break;
                    }
                    k++;
                }
            }

            if (insideCardContent && cardLineIdx !== -1) {
                // Remove Card and CardContent lines, replace with flex-1 wrapper
                // Remove from cardLineIdx to cardContentLineIdx (inclusive)
                // But there might be CardHeader between Card and CardContent - only remove if
                // CardContent is the only child (no CardHeader)
                let hasCardHeader = false;
                for (let j = cardLineIdx + 1; j < cardContentLineIdx; j++) {
                    if (newLines[j].trim().includes('CardHeader')) {
                        hasCardHeader = true;
                        break;
                    }
                }

                if (!hasCardHeader) {
                    // Simple case: Card > CardContent > VirtualDataTable
                    // Remove Card and CardContent, add flex-1 wrapper
                    const cardIndent = newLines[cardLineIdx].match(/^(\s*)/)?.[1] || '';

                    // Remove lines from cardLineIdx to cardContentLineIdx
                    newLines.splice(cardLineIdx, cardContentLineIdx - cardLineIdx + 1);

                    // Add flex-1 wrapper
                    newLines.push(`${cardIndent}<div className="flex-1 min-h-0">`);

                    // Add VirtualDataTable lines
                    for (let k = i; k <= vtEndIdx; k++) {
                        newLines.push(`${cardIndent}    ${lines[k].trim()}`);
                    }
                    newLines.push(`${cardIndent}</div>`);

                    // Skip past VirtualDataTable
                    i = vtEndIdx + 1;

                    // Now we need to skip the closing </CardContent> and </Card>
                    while (i < lines.length) {
                        const nextTrimmed = lines[i].trim();
                        if (nextTrimmed === '</CardContent>' || nextTrimmed === '</Card>') {
                            i++;
                            continue;
                        }
                        break;
                    }
                    continue;
                }
            }

            // Default: just wrap in flex-1 min-h-0
            // Check if already wrapped
            const prevLine = newLines.length > 0 ? newLines[newLines.length - 1].trim() : '';
            if (prevLine.includes('flex-1 min-h-0')) {
                // Already wrapped, just add the line
                newLines.push(line);
                i++;
                continue;
            }

            newLines.push(`${lineIndent}<div className="flex-1 min-h-0">`);
            for (let k = i; k <= vtEndIdx; k++) {
                newLines.push(`${lineIndent}    ${lines[k].trim()}`);
            }
            newLines.push(`${lineIndent}</div>`);
            i = vtEndIdx + 1;
            continue;
        }

        newLines.push(line);
        i++;
    }

    content = newLines.join('\n');

    if (content !== original) {
        fs.writeFileSync(filePath, content, 'utf-8');
        console.log(`MODIFIED: ${filePath}`);
        modified++;
    } else {
        console.log(`SKIP: ${filePath}`);
    }
}

console.log(`\nDone! Modified: ${modified}/${allFiles.length}`);
