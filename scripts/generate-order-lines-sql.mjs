import XLSX from 'xlsx';
import path from 'path';

const RAW_DIR = 'documents/raw';
const wb = XLSX.readFile(path.join(RAW_DIR, 'mk 오더/MK 오더팀 - 씨원 오더리스트.xlsm'));

const seasonSheets = ['MK FALL26', 'MK TRANS26', 'MK SPRING26', 'MK RESORT26', 'MK FALL25', 'MK TRANS25', 'MK SPRING25', 'MK RESORT25'];
const seasonMap = {
    'MK FALL26': 'FA26-MK', 'MK TRANS26': 'TR26-MK', 'MK SPRING26': 'SP26-MK', 'MK RESORT26': 'RS26-MK',
    'MK FALL25': 'FA25-MK', 'MK TRANS25': 'TR25-MK', 'MK SPRING25': 'SP25-MK', 'MK RESORT25': 'RS25-MK',
};

function excelDateToISO(serial) {
    if (!serial || typeof serial !== 'number' || serial < 1000) return null;
    const utcDays = Math.floor(serial - 25569);
    const d = new Date(utcDays * 86400 * 1000);
    return d.toISOString().split('T')[0];
}

function esc(s) { return (s || '').replace(/'/g, "''"); }

// Collect order lines grouped by season for batch inserts
const batches = {};
let totalLines = 0;

for (const sheetName of seasonSheets) {
    if (!wb.Sheets[sheetName]) continue;
    const rows = XLSX.utils.sheet_to_json(wb.Sheets[sheetName], { defval: '' });
    const seasonCode = seasonMap[sheetName];
    if (!batches[seasonCode]) batches[seasonCode] = [];

    for (const row of rows) {
        const factoryName = (row['FACTORY NAME'] || row['FACTORU NAME'] || '').toString().trim();
        const po = (row['PO#'] || '').toString().trim();
        const articleName = (row['MK ARTICLE NAME'] || '').toString().trim();
        const color = (row['                         COLOR                                              '] || row['COLOR'] || '').toString().trim();
        const qty = parseFloat(row['QTY']) || 0;
        const dest = (row['Destination'] || '').toString().trim();
        const status = (row['공정 현황'] || row['공정 현황(08/29)'] || row['공정 현황(05/21)'] || '').toString().trim();
        const remarks = (row['REMARKS'] || row['비고'] || '').toString().trim();

        // Clean color name (remove notes like "출고완료")
        let cleanColor = color;
        if (cleanColor.includes('출고완료')) {
            cleanColor = cleanColor.replace(/\s*\d*M?\s*출고완료/, '').trim();
        }

        if (!articleName || !cleanColor || qty <= 0) continue;

        // Map status to order_lines status
        let olStatus = 'PENDING';
        const statusLower = status.toLowerCase();
        if (statusLower.includes('출고') || statusLower.includes('완료') || statusLower.includes('shipped')) olStatus = 'SHIPPED';
        else if (statusLower.includes('생산') || statusLower.includes('진행') || statusLower.includes('producing')) olStatus = 'PRODUCING';
        else if (statusLower.includes('취소') || statusLower.includes('cancel')) olStatus = 'CANCELLED';

        batches[seasonCode].push({
            factoryName, po, articleName, color: cleanColor, qty, dest, olStatus, remarks
        });
        totalLines++;
    }
}

// Output SQL using subqueries for FK lookups
let batchNum = 0;
for (const [seasonCode, lines] of Object.entries(batches)) {
    // Split into chunks of 100 for manageable SQL
    for (let i = 0; i < lines.length; i += 100) {
        batchNum++;
        const chunk = lines.slice(i, i + 100);
        const values = chunk.map(l => {
            const destStr = l.dest ? `'${esc(l.dest)}'` : 'NULL';
            const poStr = l.po ? `'${esc(l.po)}'` : 'NULL';
            const remarksStr = l.remarks ? `'${esc(l.remarks)}'` : 'NULL';
            const factoryLookup = l.factoryName
                ? `(SELECT id FROM factories WHERE name = '${esc(l.factoryName)}' LIMIT 1)`
                : 'NULL';

            return `(
  (SELECT id FROM products WHERE canonical_name = '${esc(l.articleName)}' LIMIT 1),
  (SELECT id FROM colors WHERE canonical_name = '${esc(l.color)}' LIMIT 1),
  ${factoryLookup},
  (SELECT id FROM seasons WHERE code = '${seasonCode}' LIMIT 1),
  'MK', '${esc(l.factoryName)}', ${poStr}, ${l.qty}, 'M', ${destStr}, '${l.olStatus}', ${remarksStr}
)`;
        });

        console.log(`-- Batch ${batchNum}: ${seasonCode} lines ${i + 1}-${i + chunk.length}`);
        console.log(`INSERT INTO order_lines (product_id, color_id, factory_id, season_id, brand, supplier_name, po_number, quantity, unit, destination, status, comments) VALUES`);
        console.log(values.join(',\n') + ';');
        console.log('');
    }
}

console.log(`-- Total: ${totalLines} order lines across ${Object.keys(batches).length} seasons`);
