#!/usr/bin/env node
/**
 * Fix VirtualDataTable pages to use flex layout with internal scroll.
 * 
 * Pattern: 
 * - Add h-full flex flex-col to the outermost return div
 * - Wrap VirtualDataTable in <div className="flex-1 min-h-0">
 */
import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';

// Find all page files with VirtualDataTable
const files = execSync(
    'grep -rl "VirtualDataTable" apps/web/src/app --include="*.tsx"',
    { encoding: 'utf-8' }
).trim().split('\n').filter(Boolean).sort();

// Skip weekly/page.tsx (already done) and _components
const skip = ['weekly/page.tsx'];
const toProcess = files.filter(f => !skip.some(s => f.includes(s)) && !f.includes('_components'));

console.log(`Found ${toProcess.length} files to process\n`);

let modified = 0;
let skipped = 0;
const errors = [];

for (const filePath of toProcess) {
    let content = fs.readFileSync(filePath, 'utf-8');
    const original = content;

    // Already has h-full flex flex-col? Skip
    if (content.includes('h-full flex flex-col')) {
        console.log(`SKIP (already done): ${filePath}`);
        skipped++;
        continue;
    }

    // Step 1: Find the return statement's opening div and add h-full flex flex-col
    // Common patterns:
    // return (\n        <div className="space-y-4 p-4">
    // return (\n        <div className="space-y-6 p-6">
    // return (\n        <div className="p-6 space-y-6">
    // return (\n        <div className="space-y-4">

    // Match the first <div after return ( with className
    const returnDivRegex = /return\s*\(\s*\n(\s*)<div\s+className="([^"]+)"/;
    const match = content.match(returnDivRegex);

    if (!match) {
        // Try fragment pattern: return (\n        <>
        if (content.match(/return\s*\(\s*\n\s*<>/)) {
            console.log(`SKIP (fragment): ${filePath}`);
            skipped++;
            continue;
        }
        console.log(`SKIP (no match): ${filePath}`);
        skipped++;
        continue;
    }

    const indent = match[1];
    let classes = match[2];

    // Remove any p-4, p-6 padding (will be handled by parent main's p-4)
    // Actually keep the padding - the main already has p-4, but some pages add extra
    // Let's just add h-full flex flex-col and keep existing classes

    // Replace space-y-X with gap-X (since we're switching to flex)
    const spaceMatch = classes.match(/space-y-(\d+)/);
    if (spaceMatch) {
        classes = classes.replace(`space-y-${spaceMatch[1]}`, `gap-${spaceMatch[1]}`);
    }

    // Add h-full flex flex-col
    const newClasses = `h-full flex flex-col ${classes}`.replace(/\s+/g, ' ').trim();

    content = content.replace(
        returnDivRegex,
        `return (\n${indent}<div className="${newClasses}"`
    );

    // Step 2: Wrap VirtualDataTable in flex-1 min-h-0 div
    // Find <VirtualDataTable and wrap it
    // Pattern: standalone VirtualDataTable (not already inside a flex-1 div)

    // Find all VirtualDataTable occurrences
    const lines = content.split('\n');
    const newLines = [];
    let i = 0;

    while (i < lines.length) {
        const line = lines[i];
        const trimmed = line.trim();

        // Check if this line has <VirtualDataTable
        if (trimmed.startsWith('<VirtualDataTable')) {
            // Check if previous non-empty line already has flex-1 min-h-0
            let prevIdx = newLines.length - 1;
            while (prevIdx >= 0 && newLines[prevIdx].trim() === '') prevIdx--;
            const prevLine = prevIdx >= 0 ? newLines[prevIdx].trim() : '';

            if (prevLine.includes('flex-1 min-h-0') || prevLine.includes('flex-1') || prevLine.includes('max-h-')) {
                // Already wrapped
                newLines.push(line);
                i++;
                continue;
            }

            // Get indentation of VirtualDataTable
            const vtIndent = line.match(/^(\s*)/)[1];
            const wrapIndent = vtIndent;
            const innerIndent = vtIndent + '    ';

            // Find the closing of VirtualDataTable (could be self-closing or multi-line)
            if (trimmed.endsWith('/>')) {
                // Single line self-closing
                newLines.push(`${wrapIndent}<div className="flex-1 min-h-0">`);
                newLines.push(`${innerIndent}${trimmed}`);
                newLines.push(`${wrapIndent}</div>`);
                i++;
            } else {
                // Multi-line - find the closing />
                newLines.push(`${wrapIndent}<div className="flex-1 min-h-0">`);
                newLines.push(`${innerIndent}${trimmed}`);
                i++;
                while (i < lines.length) {
                    const nextLine = lines[i];
                    const nextTrimmed = nextLine.trim();
                    newLines.push(`${innerIndent}${nextTrimmed}`);
                    i++;
                    if (nextTrimmed === '/>' || nextTrimmed.endsWith('/>')) {
                        break;
                    }
                }
                newLines.push(`${wrapIndent}</div>`);
            }
        } else {
            newLines.push(line);
            i++;
        }
    }

    content = newLines.join('\n');

    if (content !== original) {
        fs.writeFileSync(filePath, content, 'utf-8');
        console.log(`MODIFIED: ${filePath}`);
        modified++;
    } else {
        console.log(`SKIP (no changes): ${filePath}`);
        skipped++;
    }
}

console.log(`\nDone! Modified: ${modified}, Skipped: ${skipped}`);
if (errors.length) {
    console.log('Errors:', errors);
}
