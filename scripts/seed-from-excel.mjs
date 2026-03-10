import XLSX from 'xlsx';
import path from 'path';
import fs from 'fs';

const RAW_DIR = 'documents/raw';

// ============================================================
// 1. 씨원 오더리스트에서 고유 제품명, 컬러, 공장명, PO# 추출
// ============================================================
const wb = XLSX.readFile(path.join(RAW_DIR, 'mk 오더/MK 오더팀 - 씨원 오더리스트.xlsm'));

const seasonSheets = ['MK FALL26', 'MK TRANS26', 'MK SPRING26', 'MK RESORT26', 'MK FALL25', 'MK TRANS25', 'MK SPRING25', 'MK RESORT25'];
const seasonMap = {
    'MK FALL26': 'FA26-MK',
    'MK TRANS26': 'TR26-MK',
    'MK SPRING26': 'SP26-MK',
    'MK RESORT26': 'RS26-MK',
    'MK FALL25': 'FA25-MK',
    'MK TRANS25': 'TR25-MK',
    'MK SPRING25': 'SP25-MK',
    'MK RESORT25': 'RS25-MK',
};

const allProducts = new Set();
const allColors = new Set();
const allFactories = new Map(); // name -> destinations
const allPOs = new Set();
const allDestinations = new Set();
const orderLines = [];

for (const sheetName of seasonSheets) {
    if (!wb.Sheets[sheetName]) continue;
    const rows = XLSX.utils.sheet_to_json(wb.Sheets[sheetName], { defval: '' });

    for (const row of rows) {
        const factoryName = (row['FACTORY NAME'] || row['FACTORU NAME'] || '').toString().trim();
        const po = (row['PO#'] || '').toString().trim();
        const articleName = (row['MK ARTICLE NAME'] || '').toString().trim();
        // Handle the weird column name with spaces
        const color = (row['                         COLOR                                              '] || row['COLOR'] || '').toString().trim();
        const qty = parseFloat(row['QTY']) || 0;
        const dest = (row['Destination'] || '').toString().trim();
        const status = (row['공정 현황'] || row['공정 현황(08/29)'] || row['공정 현황(05/21)'] || '').toString().trim();
        const orderDate = row['오더 받은 날짜'];
        const deliveryDate = row['납기 또는 출고일'];
        const remarks = (row['REMARKS'] || row['비고'] || '').toString().trim();

        if (!articleName || !color || qty <= 0) continue;

        allProducts.add(articleName);
        allColors.add(color);
        if (factoryName) {
            if (!allFactories.has(factoryName)) allFactories.set(factoryName, new Set());
            if (dest) allFactories.get(factoryName).add(dest);
        }
        if (po) allPOs.add(po);
        if (dest) allDestinations.add(dest);

        orderLines.push({
            season: seasonMap[sheetName],
            factoryName,
            po,
            articleName,
            color,
            qty,
            status,
            orderDate,
            deliveryDate,
            dest,
            remarks,
        });
    }
}

// ============================================================
// 2. 발주서에서 추가 데이터 추출
// ============================================================
const poWb = XLSX.readFile(path.join(RAW_DIR, 'mk 오더/MK 오더팀 - 발주서.xls'));
const poSheet = XLSX.utils.sheet_to_json(poWb.Sheets['MK'], { defval: '' });
// PO number: STPO-25-440, TO: ㈜유성 C&F
// Items: MK SIG SEMI LUX SM with colors BALLET, BLACK, BRIGHT WHITE, BROWN, etc.
// Unit price: 7.25 USD

console.log('=== SUMMARY ===');
console.log(`Unique products: ${allProducts.size}`);
console.log(`Unique colors: ${allColors.size}`);
console.log(`Unique factories: ${allFactories.size}`);
console.log(`Unique POs: ${allPOs.size}`);
console.log(`Total order lines (qty > 0): ${orderLines.length}`);
console.log(`Seasons with data: ${[...new Set(orderLines.map(o => o.season))].join(', ')}`);

console.log('\n=== PRODUCTS ===');
[...allProducts].sort().forEach(p => console.log(`  ${p}`));

console.log('\n=== COLORS (first 50) ===');
[...allColors].sort().slice(0, 50).forEach(c => console.log(`  ${c}`));

console.log('\n=== FACTORIES ===');
[...allFactories.entries()].sort((a, b) => a[0].localeCompare(b[0])).forEach(([name, dests]) => {
    console.log(`  ${name} -> ${[...dests].join(', ')}`);
});

// ============================================================
// 3. 유성 오더리스트
// ============================================================
console.log('\n=== 유성 오더리스트 ===');
const ysWb = XLSX.readFile(path.join(RAW_DIR, 'mk 오더/MK 오더팀 - 유성 오더리스트.xlsx'));
for (const sn of ysWb.SheetNames) {
    const rows = XLSX.utils.sheet_to_json(ysWb.Sheets[sn], { defval: '' });
    console.log(`  Sheet "${sn}": ${rows.length} rows`);
    if (rows.length > 0) {
        console.log(`  Columns: ${Object.keys(rows[0]).join(' | ')}`);
        rows.slice(0, 5).forEach(r => console.log(`  ${JSON.stringify(r)}`));
    }
}

// ============================================================
// 4. Generate SQL for products
// ============================================================
console.log('\n\n=== SQL: PRODUCTS ===');
const productTypeMap = {
    'MK SIG SM': 'SIGNATURE',
    'MK SIG MD': 'SIGNATURE',
    'MK SIG XS': 'SIGNATURE',
    'MK SIG SEMI LUX SM': 'SIGNATURE',
    'MK SIG SEMI LUX SM (50g nonwoven)': 'SIGNATURE',
    'SOLID MK PEBBLE PVC': 'SOLID',
    'SOLID MK PEBBLE PU': 'SOLID',
    'SOLID SAFFIANO PVC': 'SAFFIANO',
    'DOUBLE SIDED SOLID SAFFIANO PVC': 'SAFFIANO',
    'HEART ALLOVER PEBBLE PVC': 'PRINT',
    'MK SIG SM WITH METALLIC LOGO': 'METALLIC',
    'DBLSD FLOATER MK SIG SM': 'FLOATER',
    'NAPPA PU': 'SOLID',
};

const productSQLValues = [];
const productCodeMap = {};
let pIdx = 0;
for (const pName of [...allProducts].sort()) {
    pIdx++;
    const code = `MK-P${String(pIdx).padStart(3, '0')}`;
    productCodeMap[pName] = code;

    // Determine product type
    let pType = 'SIGNATURE'; // default
    for (const [key, val] of Object.entries(productTypeMap)) {
        if (pName.toUpperCase().includes(key.toUpperCase())) {
            pType = val;
            break;
        }
    }
    // More specific checks
    if (pName.includes('SAFFIANO')) pType = 'SAFFIANO';
    if (pName.includes('METALLIC')) pType = 'METALLIC';
    if (pName.includes('FLOATER') || pName.includes('DBLSD')) pType = 'FLOATER';
    if (pName.includes('PEBBLE')) pType = 'SOLID';
    if (pName.includes('NAPPA')) pType = 'SOLID';
    if (pName.includes('HEART') || pName.includes('ALLOVER') || pName.includes('STARS') || pName.includes('STRIPE')) pType = 'PRINT';

    const escaped = pName.replace(/'/g, "''");
    productSQLValues.push(`('${code}', '${escaped}', 'MK', '${pType}', 0.6, 137, 'PVC', false, 'M', 'ACTIVE')`);
}

console.log(`INSERT INTO products (internal_code, canonical_name, brand, product_type, thickness_mm, width_cm, backing_type, is_double_sided, unit, status) VALUES`);
console.log(productSQLValues.join(',\n'));
console.log(';');

// ============================================================
// 5. Generate SQL for colors
// ============================================================
console.log('\n\n=== SQL: COLORS ===');
const colorSQLValues = [];
let cIdx = 0;
for (const cName of [...allColors].sort()) {
    cIdx++;
    const pCode = `P-${String(cIdx).padStart(3, '0')}`;
    const escaped = cName.replace(/'/g, "''");
    colorSQLValues.push(`('${escaped}', '${pCode}', 'MK', 'ACTIVE')`);
}
console.log(`INSERT INTO colors (canonical_name, p_code, brand, status) VALUES`);
console.log(colorSQLValues.join(',\n'));
console.log(';');

// ============================================================
// 6. Generate SQL for suppliers (factories as suppliers)
// ============================================================
console.log('\n\n=== SQL: SUPPLIERS ===');
const supplierSQLValues = [];
for (const [name, dests] of [...allFactories.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
    const escaped = name.replace(/'/g, "''");
    const destArr = [...dests];
    let country = 'KR';
    const nameLower = name.toLowerCase();
    if (nameLower.includes('india') || nameLower.includes('k h exports')) country = 'IN';
    else if (nameLower.includes('cambodia') || nameLower.includes('siglo') || nameLower.includes('superl') || nameLower.includes('dluxe') || nameLower.includes('cndegre') || nameLower.includes('fmf')) country = 'KH';
    else if (nameLower.includes('china') || nameLower.includes('zhejiang') || nameLower.includes('fujian') || nameLower.includes('belt master') || nameLower.includes('huazeng') || nameLower.includes('xinghai') || nameLower.includes('fulin')) country = 'CN';
    else if (nameLower.includes('vn') || nameLower.includes('vietnam') || nameLower.includes('simone') || nameLower.includes('power loong') || nameLower.includes('hq footwear')) country = 'VN';
    else if (nameLower.includes('hk') || nameLower.includes('hong kong') || nameLower.includes('ventura') || nameLower.includes('well leather')) country = 'HK';
    else if (nameLower.includes('boyolali') || nameLower.includes('js corp')) country = 'ID';
    else if (nameLower.includes('philippines') || nameLower.includes('monterey')) country = 'PH';
    else if (nameLower.includes('bangladesh') || nameLower.includes('ampersand')) country = 'IN';

    const shortName = name.split(/[\s(]/)[0].toUpperCase().slice(0, 15);
    supplierSQLValues.push(`('${escaped}', '${shortName}', '${country}', 'Asia', ARRAY['MK'], 'XLS', 'NET 30', 'ACTIVE')`);
}
console.log(`INSERT INTO suppliers (name, short_name, country, region, brand_domain, po_format, payment_terms, status) VALUES`);
console.log(supplierSQLValues.join(',\n'));
console.log(';');

// Write order lines count per season
console.log('\n\n=== ORDER LINES PER SEASON ===');
const seasonCounts = {};
for (const ol of orderLines) {
    seasonCounts[ol.season] = (seasonCounts[ol.season] || 0) + 1;
}
for (const [s, c] of Object.entries(seasonCounts).sort()) {
    console.log(`  ${s}: ${c} lines`);
}

// Write total quantity per season
console.log('\n=== TOTAL QTY PER SEASON ===');
const seasonQty = {};
for (const ol of orderLines) {
    seasonQty[ol.season] = (seasonQty[ol.season] || 0) + ol.qty;
}
for (const [s, q] of Object.entries(seasonQty).sort()) {
    console.log(`  ${s}: ${q.toLocaleString()} M`);
}
