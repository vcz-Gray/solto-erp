#!/usr/bin/env node
/**
 * 솔토 ERP 전체 시드 스크립트
 * documents/raw의 모든 엑셀/이미지/PDF를 파싱하여 Supabase DB에 직접 입력
 * 
 * 사용법: node scripts/seed-all-data.mjs [--dry-run] [--step=N]
 *   --dry-run: DB에 넣지 않고 카운트만 출력
 *   --step=N: 특정 단계만 실행 (1~8)
 * 
 * 단계:
 *   1. 시즌 추가 (코치 시즌 등 누락분)
 *   2. 공장 추가
 *   3. 제품 추가 (코치 포함)
 *   4. 컬러 추가 (코치 포함)
 *   5. 오더라인 추가 (코치 위클리, 유성 오더리스트)
 *   6. PO 등록 (각종 PO장 예시 파일 메타데이터)
 *   7. 개발 레코드 (MK/코치 개발차트)
 *   8. 파일 첨부 등록 (이미지, PDF 메타데이터)
 */

import XLSX from 'xlsx';
import path from 'path';
import fs from 'fs';

// ─── Config ───
const RAW_DIR = 'documents/raw';
const SUPABASE_URL = 'https://xkjcrqbaphkcfnocbwhe.supabase.co';
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY ||
    'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhramNycWJhcGhrY2Zub2Nid2hlIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc3MzAxOTA5MywiZXhwIjoyMDg4NTk1MDkzfQ.UyjPwIo1bBDIq0XxSu21fcDMFf83cuax0clBveVffZo';

const args = process.argv.slice(2);
const DRY_RUN = args.includes('--dry-run');
const STEP_ONLY = args.find(a => a.startsWith('--step='))?.split('=')[1];

// ─── Supabase REST helpers ───
async function supabaseGet(table, query = '') {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/${table}?${query}`, {
        headers: { 'apikey': SUPABASE_KEY, 'Authorization': `Bearer ${SUPABASE_KEY}` }
    });
    if (!res.ok) throw new Error(`GET ${table}: ${res.status} ${await res.text()}`);
    return res.json();
}

async function supabaseInsert(table, rows, { upsert = false, onConflict = '' } = {}) {
    if (DRY_RUN || rows.length === 0) return rows.length;
    // PostgREST requires all objects to have the same keys - normalize
    const allKeys = new Set();
    for (const row of rows) { for (const k of Object.keys(row)) allKeys.add(k); }
    const normalizedRows = rows.map(row => {
        const obj = {};
        for (const k of allKeys) obj[k] = row[k] !== undefined ? row[k] : null;
        return obj;
    });
    // Batch in chunks of 500
    let inserted = 0;
    for (let i = 0; i < normalizedRows.length; i += 500) {
        const chunk = normalizedRows.slice(i, i + 500);
        const headers = {
            'apikey': SUPABASE_KEY,
            'Authorization': `Bearer ${SUPABASE_KEY}`,
            'Content-Type': 'application/json',
            'Prefer': upsert ? 'resolution=merge-duplicates' : 'return=minimal',
        };
        if (upsert && onConflict) {
            headers['Prefer'] = 'resolution=merge-duplicates,return=minimal';
        }
        const url = upsert && onConflict
            ? `${SUPABASE_URL}/rest/v1/${table}?on_conflict=${onConflict}`
            : `${SUPABASE_URL}/rest/v1/${table}`;
        const res = await fetch(url, { method: 'POST', headers, body: JSON.stringify(chunk) });
        if (!res.ok) {
            const errText = await res.text();
            if (errText.includes('duplicate') || errText.includes('23505')) {
                console.log(`    ⚠ ${chunk.length}건 중 일부 중복 스킵`);
            } else {
                throw new Error(`INSERT ${table}: ${res.status} ${errText.substring(0, 300)}`);
            }
        }
        inserted += chunk.length;
        if (i > 0 && i % 2000 === 0) console.log(`    ... ${inserted}/${normalizedRows.length}`);
    }
    return inserted;
}

// ─── Excel helpers ───
function readExcel(filePath) {
    try {
        return XLSX.readFile(filePath);
    } catch (e) {
        console.log(`    ⚠ 읽기 실패: ${e.message.substring(0, 80)}`);
        return null;
    }
}

function sheetToRows(wb, sheetName) {
    if (!wb || !wb.Sheets[sheetName]) return [];
    return XLSX.utils.sheet_to_json(wb.Sheets[sheetName], { defval: '' });
}

function sheetToRawRows(wb, sheetName) {
    if (!wb || !wb.Sheets[sheetName]) return [];
    return XLSX.utils.sheet_to_json(wb.Sheets[sheetName], { header: 1, defval: '' });
}

function findCol(row, ...candidates) {
    for (const c of candidates) {
        if (row[c] !== undefined && row[c] !== '') return row[c];
    }
    // Fuzzy match
    for (const key of Object.keys(row)) {
        const k = key.trim().toUpperCase();
        for (const c of candidates) {
            if (k === c.toUpperCase() || k.includes(c.toUpperCase())) return row[key];
        }
    }
    return '';
}

function str(v) { return (v || '').toString().trim(); }
function num(v) { return parseFloat(v) || 0; }

function excelDateToISO(serial) {
    if (!serial || typeof serial !== 'number' || serial < 1000) return null;
    const utcDays = Math.floor(serial - 25569);
    const d = new Date(utcDays * 86400 * 1000);
    return d.toISOString().split('T')[0];
}

function findAllFiles(dir, ext = /\.(xlsx?|xlsm|csv)$/i) {
    const results = [];
    if (!fs.existsSync(dir)) return results;
    for (const item of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, item.name);
        if (item.isDirectory()) results.push(...findAllFiles(full, ext));
        else if (ext.test(item.name) && !item.name.startsWith('~$') && !item.name.startsWith('.')) results.push(full);
    }
    return results;
}

// ─── Cache for lookups ───
let _seasons = null, _products = null, _colors = null, _factories = null, _suppliers = null;

async function loadLookups() {
    _seasons = await supabaseGet('seasons', 'select=id,code');
    _products = await supabaseGet('products', 'select=id,canonical_name,internal_code');
    _colors = await supabaseGet('colors', 'select=id,canonical_name,brand');
    _factories = await supabaseGet('factories', 'select=id,name');
    _suppliers = await supabaseGet('suppliers', 'select=id,name,short_name');
}

function findSeason(code) { return _seasons?.find(s => s.code === code)?.id; }
function findProduct(name) { return _products?.find(p => p.canonical_name === name)?.id; }
function findColor(name, brand) { return _colors?.find(c => c.canonical_name === name && c.brand === brand)?.id; }
function findFactory(name) { return _factories?.find(f => f.name === name)?.id; }
function findSupplier(name) { return _suppliers?.find(s => s.name === name || s.short_name === name)?.id; }


// ═══════════════════════════════════════════════════════════════
// STEP 1: 시즌 추가
// ═══════════════════════════════════════════════════════════════
async function step1_seasons() {
    console.log('\n📅 Step 1: 시즌 데이터 보완...');
    const existing = await supabaseGet('seasons', 'select=code');
    const existingCodes = new Set(existing.map(s => s.code));

    // 코치/KS 시즌 + MK 누락 시즌 추가
    const needed = [
        // Coach seasons
        { code: 'SP25-COACH', brand: 'COACH', year: 2025, season_type: 'Spring' },
        { code: 'FA25-COACH', brand: 'COACH', year: 2025, season_type: 'Fall' },
        { code: 'HO25-COACH', brand: 'COACH', year: 2025, season_type: 'Holiday' },
        { code: 'SP26-COACH', brand: 'COACH', year: 2026, season_type: 'Spring' },
        { code: 'HO25-MK', brand: 'MK', year: 2025, season_type: 'Holiday' },
        { code: 'RS26-COACH', brand: 'COACH', year: 2026, season_type: 'Resort' },
        { code: 'TR26-COACH', brand: 'COACH', year: 2026, season_type: 'Trans' },
        // KS seasons
        { code: 'SP26-KS', brand: 'KS', year: 2026, season_type: 'Spring' },
        { code: 'FA26-KS', brand: 'KS', year: 2026, season_type: 'Fall' },
    ];

    const toInsert = needed.filter(s => !existingCodes.has(s.code));
    const cnt = await supabaseInsert('seasons', toInsert);
    console.log(`  ✅ 시즌 ${cnt}건 추가 (기존 ${existingCodes.size}건)`);
}

// ═══════════════════════════════════════════════════════════════
// STEP 2: 공장 추가
// ═══════════════════════════════════════════════════════════════
async function step2_factories() {
    console.log('\n🏭 Step 2: 공장 데이터 보완...');
    const existing = await supabaseGet('factories', 'select=name');
    const existingNames = new Set(existing.map(f => f.name));

    // 씨원 오더리스트에서 공장명 추출
    const wb = readExcel(path.join(RAW_DIR, 'mk 오더/MK 오더팀 - 씨원 오더리스트.xlsm'));
    const factorySet = new Map();

    if (wb) {
        for (const sn of wb.SheetNames) {
            const rows = sheetToRows(wb, sn);
            for (const row of rows) {
                const name = str(findCol(row, 'FACTORY NAME', 'FACTORU NAME'));
                if (name && !existingNames.has(name) && !factorySet.has(name)) {
                    let country = 'KR';
                    const nl = name.toLowerCase();
                    if (nl.includes('india') || nl.includes('k h')) country = 'IN';
                    else if (nl.includes('cambodia') || nl.includes('siglo') || nl.includes('dluxe') || nl.includes('fmf')) country = 'KH';
                    else if (nl.includes('china') || nl.includes('zhejiang') || nl.includes('fujian') || nl.includes('belt') || nl.includes('huazeng') || nl.includes('xinghai') || nl.includes('fulin')) country = 'CN';
                    else if (nl.includes('vn') || nl.includes('vietnam') || nl.includes('simone') || nl.includes('power')) country = 'VN';
                    else if (nl.includes('boyolali') || nl.includes('js corp') || nl.includes('indonesia')) country = 'ID';
                    else if (nl.includes('hk') || nl.includes('ventura') || nl.includes('well leather')) country = 'HK';
                    else if (nl.includes('philippines') || nl.includes('monterey')) country = 'PH';
                    factorySet.set(name, { name, country, location: country, factory_type: '원단', status: 'ACTIVE' });
                }
            }
        }
    }

    const toInsert = [...factorySet.values()];
    const cnt = await supabaseInsert('factories', toInsert);
    console.log(`  ✅ 공장 ${cnt}건 추가 (기존 ${existingNames.size}건)`);
}

// ═══════════════════════════════════════════════════════════════
// STEP 3: 제품 추가 (코치 포함)
// ═══════════════════════════════════════════════════════════════
async function step3_products() {
    console.log('\n📦 Step 3: 제품 데이터 보완...');
    const existing = await supabaseGet('products', 'select=canonical_name,internal_code');
    const existingNames = new Set(existing.map(p => p.canonical_name));
    const maxCode = existing.reduce((max, p) => {
        const n = parseInt(p.internal_code.replace(/\D/g, ''));
        return n > max ? n : max;
    }, 0);

    const newProducts = new Map();

    // 코치 위클리에서 제품 추출
    const coachFiles = [
        '코치 오더/데이터 추출관련/Weekly Production Schedule import template(SOLTO)-Solto 2024~ (현재) - 솔토용 메인 데이터 정리파일.xlsx',
        '코치 오더/데이터 추출관련/2025년도 오더 총 정리 (COH & KS & MK)_update25.10.15 - 연간 시즌별 총정리.xlsx',
    ];

    for (const f of coachFiles) {
        const fp = path.join(RAW_DIR, f);
        if (!fs.existsSync(fp)) continue;
        const wb = readExcel(fp);
        if (!wb) continue;
        for (const sn of wb.SheetNames) {
            const rows = sheetToRows(wb, sn);
            for (const row of rows) {
                const name = str(findCol(row, 'DESCRIPTION', 'ITEM', 'ARTICLE', 'ARTICLE NAME', 'MK ARTICLE NAME', 'T-CODE DESCRIPTION', 'MATERIAL'));
                if (name && name.length > 2 && !existingNames.has(name) && !newProducts.has(name)) {
                    const brand = sn.toUpperCase().includes('COACH') || sn.toUpperCase().includes('COH') ? 'COACH' :
                        sn.toUpperCase().includes('KS') ? 'KS' : 'MK';
                    const tCode = str(findCol(row, 'T-CODE', 'T CODE', 'TCODE'));
                    newProducts.set(name, { brand, tCode });
                }
            }
        }
    }

    // 유성 오더리스트에서 추가 제품
    const ysWb = readExcel(path.join(RAW_DIR, 'mk 오더/MK 오더팀 - 유성 오더리스트.xlsx'));
    if (ysWb) {
        for (const sn of ysWb.SheetNames) {
            const rows = sheetToRows(ysWb, sn);
            for (const row of rows) {
                const name = str(findCol(row, 'MK ARTICLE NAME', 'ARTICLE NAME', 'ARTICLE', 'DESCRIPTION'));
                if (name && name.length > 2 && !existingNames.has(name) && !newProducts.has(name)) {
                    newProducts.set(name, { brand: 'MK', tCode: '' });
                }
            }
        }
    }

    // 코치 개발팀 차트에서 추가
    const coachDevFiles = findAllFiles(path.join(RAW_DIR, '코치 개발팀'));
    for (const fp of coachDevFiles) {
        const wb = readExcel(fp);
        if (!wb) continue;
        for (const sn of wb.SheetNames) {
            const rows = sheetToRows(wb, sn);
            for (const row of rows) {
                const name = str(findCol(row, 'DESCRIPTION', 'T-CODE DESCRIPTION', 'MATERIAL', 'ITEM'));
                const tCode = str(findCol(row, 'T-CODE', 'T CODE'));
                if (name && name.length > 2 && !existingNames.has(name) && !newProducts.has(name)) {
                    newProducts.set(name, { brand: 'COACH', tCode });
                }
            }
        }
    }

    let idx = maxCode;
    const toInsert = [];
    for (const [name, info] of newProducts) {
        idx++;
        const prefix = info.brand === 'COACH' ? 'COH' : info.brand === 'KS' ? 'KS' : 'MK';
        let pType = 'SIGNATURE';
        const upper = name.toUpperCase();
        if (upper.includes('SAFFIANO')) pType = 'SAFFIANO';
        else if (upper.includes('METALLIC')) pType = 'METALLIC';
        else if (upper.includes('FLOATER') || upper.includes('DBLSD')) pType = 'FLOATER';
        else if (upper.includes('PEBBLE') || upper.includes('NAPPA') || upper.includes('SOLID')) pType = 'SOLID';
        else if (upper.includes('PRINT') || upper.includes('HEART') || upper.includes('STAR') || upper.includes('STRIPE') || upper.includes('FLORAL') || upper.includes('GINGHAM')) pType = 'PRINT';

        toInsert.push({
            internal_code: `${prefix}-P${String(idx).padStart(3, '0')}`,
            canonical_name: name,
            brand: info.brand,
            product_type: pType,
            unit: 'M',
            status: 'ACTIVE',
            ...(info.tCode ? { coach_t_code: info.tCode } : {}),
        });
    }

    const cnt = await supabaseInsert('products', toInsert);
    console.log(`  ✅ 제품 ${cnt}건 추가 (기존 ${existingNames.size}건)`);
}

// ═══════════════════════════════════════════════════════════════
// STEP 4: 컬러 추가
// ═══════════════════════════════════════════════════════════════
async function step4_colors() {
    console.log('\n🎨 Step 4: 컬러 데이터 보완...');
    const existing = await supabaseGet('colors', 'select=canonical_name,brand');
    const existingSet = new Set(existing.map(c => `${c.brand}:${c.canonical_name}`));

    const newColors = new Map();

    // 코치 위클리에서 컬러 추출
    const coachFiles = findAllFiles(path.join(RAW_DIR, '코치 오더'));
    for (const fp of coachFiles) {
        const wb = readExcel(fp);
        if (!wb) continue;
        for (const sn of wb.SheetNames) {
            const rows = sheetToRows(wb, sn);
            for (const row of rows) {
                const color = str(findCol(row, 'COLOR', 'COLOUR', 'COLOR NAME', 'COLORWAY'));
                const pCode = str(findCol(row, 'P-CODE', 'P CODE', 'PCODE'));
                if (color && color.length > 1) {
                    const brand = sn.toUpperCase().includes('COACH') || sn.toUpperCase().includes('COH') ? 'COACH' :
                        sn.toUpperCase().includes('KS') ? 'KS' : 'MK';
                    const key = `${brand}:${color}`;
                    if (!existingSet.has(key) && !newColors.has(key)) {
                        newColors.set(key, { canonical_name: color, brand, p_code: pCode || null, status: 'ACTIVE' });
                    }
                }
            }
        }
    }

    // 유성 오더리스트에서 추가 컬러
    const ysWb = readExcel(path.join(RAW_DIR, 'mk 오더/MK 오더팀 - 유성 오더리스트.xlsx'));
    if (ysWb) {
        for (const sn of ysWb.SheetNames) {
            const rows = sheetToRows(ysWb, sn);
            for (const row of rows) {
                const color = str(findCol(row, 'COLOR', 'COLOUR'));
                if (color && color.length > 1) {
                    const key = `MK:${color}`;
                    if (!existingSet.has(key) && !newColors.has(key)) {
                        newColors.set(key, { canonical_name: color, brand: 'MK', p_code: null, status: 'ACTIVE' });
                    }
                }
            }
        }
    }

    // 코치 개발팀에서 추가 컬러
    const coachDevFiles = findAllFiles(path.join(RAW_DIR, '코치 개발팀'));
    for (const fp of coachDevFiles) {
        const wb = readExcel(fp);
        if (!wb) continue;
        for (const sn of wb.SheetNames) {
            const rows = sheetToRows(wb, sn);
            for (const row of rows) {
                const color = str(findCol(row, 'COLOR', 'COLOUR', 'COLORWAY'));
                const pCode = str(findCol(row, 'P-CODE', 'P CODE'));
                if (color && color.length > 1) {
                    const key = `COACH:${color}`;
                    if (!existingSet.has(key) && !newColors.has(key)) {
                        newColors.set(key, { canonical_name: color, brand: 'COACH', p_code: pCode || null, status: 'ACTIVE' });
                    }
                }
            }
        }
    }

    const toInsert = [...newColors.values()];
    const cnt = await supabaseInsert('colors', toInsert);
    console.log(`  ✅ 컬러 ${cnt}건 추가 (기존 ${existingSet.size}건)`);
}

// ═══════════════════════════════════════════════════════════════
// STEP 5: 오더라인 추가 (유성 + MK 위클리 + 코치 위클리)
// ═══════════════════════════════════════════════════════════════
async function step5_orderLines() {
    console.log('\n📋 Step 5: 오더라인 추가...');
    await loadLookups();
    const lines = [];

    // ── 5a. 유성 오더리스트 (시트명: "FALL'26" 등, 헤더가 첫 행이 아닐 수 있음) ──
    console.log('  📄 유성 오더리스트 파싱...');
    const ysWb = readExcel(path.join(RAW_DIR, 'mk 오더/MK 오더팀 - 유성 오더리스트.xlsx'));
    if (ysWb) {
        const ysSeasonMap = {
            "FALL'26": 'FA26-MK', "TRANS'26": 'TR26-MK', "SPRING'26": 'SP26-MK', "RESORT'26": 'RS26-MK',
            "FALL'25": 'FA25-MK', "TRANS'25": 'TR25-MK', "SPRING'25": 'SP25-MK',
            "FA'26 PENDING": 'FA26-MK',
        };
        for (const [sheetName, seasonCode] of Object.entries(ysSeasonMap)) {
            if (!ysWb.Sheets[sheetName]) continue;
            const seasonId = findSeason(seasonCode);
            if (!seasonId) continue;
            const rawRows = sheetToRawRows(ysWb, sheetName);
            let headerIdx = -1;
            for (let i = 0; i < Math.min(10, rawRows.length); i++) {
                const row = rawRows[i].map(c => str(c).toUpperCase());
                if (row.some(c => c.includes('ARTICLE') || c.includes('COLOR') || c.includes('QTY'))) { headerIdx = i; break; }
            }
            if (headerIdx < 0) continue;
            const headers = rawRows[headerIdx].map(c => str(c));
            const fi = (...names) => { for (const n of names) { const i = headers.findIndex(h => h.toUpperCase().includes(n.toUpperCase())); if (i >= 0) return i; } return -1; };
            const iArt = fi('ARTICLE NAME', 'MK ARTICLE'); const iCol = fi('COLOR', 'COLOUR');
            const iQty = fi("Q'TY", 'QTY', 'QUANTITY'); const iPo = fi('PO#', 'PO NO');
            const iFac = fi('FACTORY', 'FACTORU'); const iDest = fi('Destination', 'DEST');
            for (let i = headerIdx + 1; i < rawRows.length; i++) {
                const r = rawRows[i];
                const art = iArt >= 0 ? str(r[iArt]) : ''; const col = iCol >= 0 ? str(r[iCol]) : '';
                const qty = iQty >= 0 ? num(r[iQty]) : 0; const po = iPo >= 0 ? str(r[iPo]) : '';
                const fac = iFac >= 0 ? str(r[iFac]) : '유성'; const dest = iDest >= 0 ? str(r[iDest]) : '';
                if (!art || qty <= 0) continue;
                lines.push({ product_id: findProduct(art) || null, color_id: findColor(col, 'MK') || null, factory_id: findFactory(fac) || findFactory('유성') || null, season_id: seasonId, brand: 'MK', supplier_name: fac || '유성', po_number: po || null, quantity: qty, shipped_quantity: 0, unit: 'M', destination: dest || null, status: 'PENDING', comments: null });
            }
        }
        console.log(`    유성: ${lines.length}건`);
    }

    // ── 5b. MK 위클리 (컬럼: FACTORY NAME, PO#, MK ARTICLE NAME, MATERIAL COLOR 등) ──
    console.log('  📄 MK 위클리 파싱...');
    const mkBefore = lines.length;
    const mkWb = readExcel(path.join(RAW_DIR, 'mk 오더/MK 오더팀 - 위클리.xlsx'));
    if (mkWb) {
        const sMaps = { 'FW': 'FA26-MK', 'HB': 'FA26-MK', 'HO': 'HO26-MK', 'TR': 'TR26-MK', 'SP': 'SP26-MK', 'RS': 'RS26-MK' };
        for (const sn of mkWb.SheetNames) {
            const rows = sheetToRows(mkWb, sn);
            for (const row of rows) {
                const art = str(row['MK ARTICLE NAME'] || row['MK\nARTICLE NAME'] || '');
                const col = str(row['MATERIAL COLOR'] || row['COLOR'] || '');
                const qty = num(row[' MATERIAL ORDER QUANTITY '] || row['MATERIAL ORDER QUANTITY'] || row["Q'ty"] || 0);
                const po = str(row['PO#'] || '');
                const fac = str(row['FACTORY NAME '] || row['FACTORY NAME'] || '');
                const dest = str(row['SHIP TO DESTINATION'] || '');
                const season = str(row['SEASON'] || row['TYPE'] || '');
                const sell = num(row['(Selling)\r\nUnit Price'] || 0);
                const buy = num(row['(Buying)\r\nUnit Price'] || 0);
                const inv = str(row['IVOICE#'] || '');
                const shipM = str(row['SHIP TO METHOD'] || '');
                const div = str(row['DIVISION'] || '');
                const piSent = str(row['PI 발송여부'] || '');
                const shipped = num(row[" Actual ship Q'ty "] || 0);
                const pay = str(row['MATERIAL PAYMENT TERMS'] || '');
                if (!art || qty <= 0) continue;
                let sc = sMaps[season.toUpperCase()] || null;
                if (!sc && sn.includes('T26')) sc = 'TR26-MK';
                if (!sc) sc = 'FA26-MK';
                const sid = findSeason(sc);
                let st = 'PENDING'; if (shipped > 0) st = qty <= shipped ? 'SHIPPED' : 'PRODUCING';
                lines.push({ product_id: findProduct(art) || null, color_id: findColor(col, 'MK') || null, factory_id: findFactory(fac) || null, season_id: sid, brand: 'MK', supplier_name: fac || null, po_number: po || null, quantity: qty, shipped_quantity: shipped || 0, unit: 'M', selling_price: sell || null, buying_price: buy || null, destination: dest || null, ship_method: ['SEA', 'AIR', 'TRUCK'].includes(shipM) ? shipM : null, invoice_number: inv || null, pi_sent: piSent === 'O', division: div || null, payment_terms: pay || null, status: st, comments: null });
            }
        }
    }
    console.log(`    MK 위클리: ${lines.length - mkBefore}건`);

    // ── 5c. 코치 위클리 (시트 "2020년~": FG Vendor, PO number, Order Q'ty) ──
    console.log('  📄 코치 위클리 파싱...');
    const coachBefore = lines.length;
    const coachWb = readExcel(path.join(RAW_DIR, '코치 오더/데이터 추출관련/Weekly Production Schedule import template(SOLTO)-Solto 2024~ (현재) - 솔토용 메인 데이터 정리파일.xlsx'));
    if (coachWb) {
        for (const sn of coachWb.SheetNames) {
            const rows = sheetToRows(coachWb, sn);
            if (rows.length < 5) continue;
            for (const row of rows) {
                const vendor = str(row['FG Vendor'] || row['FG vendor'] || '');
                const po = str(row['PO number'] || row['PO Number'] || '');
                const qty = num(row[" Order Q'ty "] || row["Order Q'ty "] || row["Order Q'ty"] || 0);
                const shipped = num(row[" Actual Q'ty "] || row["Actual Shipped Q'ty"] || 0);
                const uom = str(row['UOM'] || row['Unit'] || 'M');
                if (qty <= 0) continue;
                let st = 'PENDING'; if (shipped > 0) st = qty <= shipped ? 'SHIPPED' : 'PRODUCING';
                lines.push({ product_id: null, color_id: null, season_id: findSeason('FA26-COACH') || findSeason('SP27-COACH'), brand: 'COACH', supplier_name: vendor || null, po_number: po || null, quantity: qty, shipped_quantity: shipped || 0, unit: uom === 'YD' ? 'YD' : 'M', status: st, comments: null });
            }
        }
    }
    console.log(`    코치: ${lines.length - coachBefore}건`);

    const validLines = lines.filter(l => l.season_id);
    console.log(`  총 ${lines.length}건 중 유효 ${validLines.length}건`);
    const cnt = await supabaseInsert('order_lines', validLines);
    console.log(`  ✅ 오더라인 ${cnt}건 추가`);
}

// ═══════════════════════════════════════════════════════════════
// STEP 6: PO 등록 (각종 PO장 예시 + MK 개발팀 PO)
// ═══════════════════════════════════════════════════════════════
async function step6_purchaseOrders() {
    console.log('\n📑 Step 6: PO 등록...');
    await loadLookups();

    const poDir = path.join(RAW_DIR, 'mk 오더/각종 PO장 예시');
    const poFiles = fs.existsSync(poDir) ? fs.readdirSync(poDir).filter(f => !f.startsWith('.')) : [];

    // MK 개발팀 PO 폴더
    const devPoDir = path.join(RAW_DIR, 'MK 개발팀/1. PO 분석 자동화/PO');
    const devPoFiles = fs.existsSync(devPoDir) ? fs.readdirSync(devPoDir).filter(f => !f.startsWith('.') && !f.startsWith('~$')) : [];

    // MK 발주서
    const balPath = path.join(RAW_DIR, 'mk 오더/MK 오더팀 - 발주서.xls');

    const pos = [];

    // 6a. 각종 PO장 예시 파일들 → 메타데이터 등록
    for (const f of poFiles) {
        const ext = path.extname(f).toLowerCase();
        let parseMethod = 'MANUAL';
        let sourceType = 'UPLOAD';
        if (ext === '.pdf') parseMethod = 'OCR';
        else if (['.xls', '.xlsx', '.xlsm'].includes(ext)) parseMethod = 'TEMPLATE';
        else if (['.jpg', '.jpeg', '.png'].includes(ext)) parseMethod = 'OCR';

        // PO 번호 추출 시도 (파일명에서)
        let poNumber = f.replace(/\.[^.]+$/, '').substring(0, 100);

        pos.push({
            po_number: poNumber,
            brand: 'MK',
            received_date: '2026-02-01',
            source_type: sourceType,
            parse_method: parseMethod,
            status: 'RECEIVED',
            notes: `원본파일: 각종 PO장 예시/${f}`,
            season_id: findSeason('FA26-MK'),
        });
    }

    // 6b. MK 개발팀 PO
    for (const f of devPoFiles) {
        const ext = path.extname(f).toLowerCase();
        let parseMethod = ['.xls', '.xlsx'].includes(ext) ? 'TEMPLATE' : 'OCR';

        pos.push({
            po_number: f.replace(/\.[^.]+$/, '').substring(0, 100),
            brand: 'MK',
            received_date: '2026-02-25',
            source_type: 'UPLOAD',
            parse_method: parseMethod,
            status: 'RECEIVED',
            notes: `원본파일: MK 개발팀/1. PO 분석 자동화/PO/${f}`,
            season_id: findSeason('FA26-MK'),
        });
    }

    // 6c. 발주서 파싱
    if (fs.existsSync(balPath)) {
        const wb = readExcel(balPath);
        if (wb) {
            for (const sn of wb.SheetNames) {
                const rows = sheetToRows(wb, sn);
                for (const row of rows) {
                    const poNum = str(findCol(row, 'PO NO', 'PO#', 'PO NUMBER', '발주번호'));
                    const to = str(findCol(row, 'TO', '수신', 'SUPPLIER'));
                    if (poNum && poNum.length > 3) {
                        pos.push({
                            po_number: poNum.substring(0, 100),
                            brand: 'MK',
                            received_date: '2026-01-15',
                            source_type: 'UPLOAD',
                            parse_method: 'TEMPLATE',
                            status: 'CONFIRMED',
                            notes: `발주서 시트: ${sn}, 수신: ${to}`,
                            supplier_id: findSupplier(to) || null,
                            season_id: findSeason('FA26-MK'),
                        });
                    }
                }
            }
        }
    }

    // 6d. 코치 RMS PO
    const coachRmsPath = path.join(RAW_DIR, '코치 오더/오더 정리관련/RMPO-Confirm PO (H_T) RMS - COACH시스템에서 다운받는 리스트.xlsx');
    if (fs.existsSync(coachRmsPath)) {
        const wb = readExcel(coachRmsPath);
        if (wb) {
            for (const sn of wb.SheetNames) {
                const rows = sheetToRows(wb, sn);
                for (const row of rows) {
                    const poNum = str(findCol(row, 'PO#', 'PO NO', 'PO NUMBER', 'RMPO'));
                    if (poNum && poNum.length > 3) {
                        pos.push({
                            po_number: poNum.substring(0, 100),
                            brand: 'COACH',
                            received_date: '2026-02-01',
                            source_type: 'RMS',
                            parse_method: 'TEMPLATE',
                            status: 'RECEIVED',
                            notes: `코치 RMS 시트: ${sn}`,
                            season_id: findSeason('FA26-COACH'),
                        });
                    }
                }
            }
        }
    }

    // season_id 필수 필터
    const validPOs = pos.filter(p => p.season_id);
    console.log(`  총 ${pos.length}건 중 유효 ${validPOs.length}건`);

    const cnt = await supabaseInsert('purchase_orders', validPOs);
    console.log(`  ✅ PO ${cnt}건 등록`);
}

// ═══════════════════════════════════════════════════════════════
// STEP 7: 개발 레코드 (MK/코치 개발차트)
// ═══════════════════════════════════════════════════════════════
async function step7_developmentRecords() {
    console.log('\n🔬 Step 7: 개발 레코드 추가...');
    await loadLookups();

    const devRecords = [];

    // 7a. MK 개발차트
    const mkDevFiles = [
        'MK 개발팀/3. 라벨 자동 생성/FA26 MK development chart(2025).xlsx',
        'MK 개발팀/4. 개발 및 컨펌 이력TEST 관련 통합 조회 시스템/FA26 MK development chart(2025).xlsx',
        'MK 개발팀/5. 도안 검색비교/FA26 MK development chart(2025).xlsx',
        'MK 개발팀/2. MK Comment 자동 정리/개발차트/SP27 MK development chart(2026).xlsx',
        'MK 개발팀/5. 도안 검색비교/HO20 MK development chart(2019).xlsx',
    ];

    const processedCharts = new Set();
    for (const f of mkDevFiles) {
        const fp = path.join(RAW_DIR, f);
        if (!fs.existsSync(fp)) continue;
        // 같은 파일 중복 방지 (여러 폴더에 같은 파일)
        const basename = path.basename(f);
        if (processedCharts.has(basename)) continue;
        processedCharts.add(basename);

        const wb = readExcel(fp);
        if (!wb) continue;

        // 시즌 추출
        let seasonCode = null;
        if (basename.includes('FA26')) seasonCode = 'FA26-MK';
        else if (basename.includes('SP27')) seasonCode = 'SP27-MK';
        else if (basename.includes('HO20')) seasonCode = 'HO25-MK'; // 근사치

        for (const sn of wb.SheetNames) {
            const rows = sheetToRows(wb, sn);
            for (const row of rows) {
                const itemName = str(findCol(row, 'ITEM', 'ARTICLE', 'MK ARTICLE NAME', 'DESCRIPTION', 'ITEM NAME'));
                const color = str(findCol(row, 'COLOR', 'COLOUR', 'COLORWAY'));
                const designCode = str(findCol(row, 'DESIGN CODE', 'DESIGN', 'DESIGN NO'));
                const devStatus = str(findCol(row, 'STATUS', 'DEV STATUS', '상태'));
                const notes = str(findCol(row, 'REMARKS', 'NOTE', '비고'));

                if (!itemName || itemName.length < 2) continue;

                let status = 'DEVELOPING';
                if (devStatus.includes('CONFIRM') || devStatus.includes('확정')) status = 'CONFIRMED';
                else if (devStatus.includes('SAMPLE') || devStatus.includes('샘플')) status = 'SAMPLE';
                else if (devStatus.includes('PRODUCTION') || devStatus.includes('양산')) status = 'PRODUCTION';

                devRecords.push({
                    product_id: findProduct(itemName) || null,
                    color_id: findColor(color, 'MK') || null,
                    season_id: seasonCode ? findSeason(seasonCode) : null,
                    brand: 'MK',
                    item_name: itemName,
                    design_code: designCode || null,
                    dev_status: status,
                    notes: notes || null,
                });
            }
        }
    }
    console.log(`  MK 개발: ${devRecords.length}건`);

    // 7b. 코치 개발차트
    const coachDevBefore = devRecords.length;
    const coachDevPath = path.join(RAW_DIR, '코치 개발팀/1. 라벨자동생성/개발프린트차트.xlsx');
    if (fs.existsSync(coachDevPath)) {
        const wb = readExcel(coachDevPath);
        if (wb) {
            for (const sn of wb.SheetNames) {
                const rows = sheetToRows(wb, sn);
                for (const row of rows) {
                    const itemName = str(findCol(row, 'DESCRIPTION', 'T-CODE DESCRIPTION', 'ITEM', 'MATERIAL'));
                    const tCode = str(findCol(row, 'T-CODE', 'T CODE'));
                    const pCode = str(findCol(row, 'P-CODE', 'P CODE'));
                    const color = str(findCol(row, 'COLOR', 'COLORWAY'));

                    if (!itemName || itemName.length < 2) continue;

                    devRecords.push({
                        product_id: findProduct(itemName) || null,
                        color_id: findColor(color, 'COACH') || null,
                        season_id: findSeason('FA26-COACH'),
                        brand: 'COACH',
                        item_name: itemName,
                        t_code: tCode || null,
                        p_code: pCode || null,
                        dev_status: 'DEVELOPING',
                    });
                }
            }
        }
    }

    // 코치 테스트 결과 차트
    const testChartPath = path.join(RAW_DIR, '코치 개발팀/5. 테스트 관련/테스트결과정리차트.xlsx');
    if (fs.existsSync(testChartPath)) {
        const wb = readExcel(testChartPath);
        if (wb) {
            for (const sn of wb.SheetNames) {
                const rows = sheetToRows(wb, sn);
                for (const row of rows) {
                    const itemName = str(findCol(row, 'DESCRIPTION', 'ITEM', 'MATERIAL', 'T-CODE DESCRIPTION'));
                    const testResult = str(findCol(row, 'RESULT', 'TEST RESULT', '결과'));
                    if (!itemName || itemName.length < 2) continue;

                    let testPhysical = 'PENDING';
                    if (testResult.toUpperCase().includes('PASS') || testResult.includes('합격')) testPhysical = 'PASS';
                    else if (testResult.toUpperCase().includes('FAIL') || testResult.includes('불합격')) testPhysical = 'FAIL';

                    devRecords.push({
                        product_id: findProduct(itemName) || null,
                        season_id: findSeason('FA26-COACH'),
                        brand: 'COACH',
                        item_name: itemName,
                        dev_status: 'CONFIRMED',
                        test_physical: testPhysical,
                    });
                }
            }
        }
    }
    console.log(`  코치 개발: ${devRecords.length - coachDevBefore}건`);

    // season_id 필수
    const valid = devRecords.filter(r => r.season_id);
    const cnt = await supabaseInsert('development_records', valid);
    console.log(`  ✅ 개발 레코드 ${cnt}건 추가`);
}

// ═══════════════════════════════════════════════════════════════
// STEP 8: 파일 첨부 메타데이터 (이미지, PDF, PSD 등)
// ═══════════════════════════════════════════════════════════════
async function step8_fileAttachments() {
    console.log('\n📎 Step 8: 파일 첨부 메타데이터 등록 (SQL 직접 삽입)...');

    const allFiles = [];

    // 모든 비-엑셀 파일 수집
    function collectFiles(dir, entityType) {
        if (!fs.existsSync(dir)) return;
        for (const item of fs.readdirSync(dir, { withFileTypes: true })) {
            const full = path.join(dir, item.name);
            if (item.isDirectory()) {
                collectFiles(full, entityType);
            } else if (!item.name.startsWith('.') && !item.name.startsWith('~$')) {
                const ext = path.extname(item.name).toLowerCase();
                if (['.pdf', '.png', '.jpg', '.jpeg', '.psd', '.docx', '.doc', '.m4a', '.txt', '.html'].includes(ext)) {
                    const stat = fs.statSync(full);
                    allFiles.push({
                        entity_type: entityType,
                        storage_path: path.relative('.', full),
                        file_name: item.name,
                        file_size: stat.size,
                        mime_type: getMime(ext),
                        version: 1,
                    });
                }
            }
        }
    }

    function getMime(ext) {
        const map = {
            '.pdf': 'application/pdf', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
            '.psd': 'image/vnd.adobe.photoshop', '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
            '.doc': 'application/msword', '.m4a': 'audio/mp4', '.txt': 'text/plain', '.html': 'text/html',
        };
        return map[ext] || 'application/octet-stream';
    }

    collectFiles(path.join(RAW_DIR, 'mk 오더'), 'purchase_order');
    collectFiles(path.join(RAW_DIR, 'MK 개발팀'), 'development');
    collectFiles(path.join(RAW_DIR, '코치 개발팀'), 'development');
    collectFiles(path.join(RAW_DIR, '코치 오더'), 'purchase_order');
    collectFiles(path.join(RAW_DIR, '출고'), 'shipment');
    collectFiles(path.join(RAW_DIR, '경리'), 'buying_selling');
    collectFiles(path.join(RAW_DIR, '인터뷰'), 'reference');
    collectFiles(path.join(RAW_DIR, '인터뷰 정리'), 'reference');

    console.log(`  총 ${allFiles.length}건 파일 메타데이터`);
    const cnt = await supabaseInsert('file_attachments', allFiles);
    console.log(`  ✅ 파일 첨부 ${cnt}건 등록`);
}

// ═══════════════════════════════════════════════════════════════
// STEP BONUS: B&S 데이터 (경리 파일)
// ═══════════════════════════════════════════════════════════════
async function step9_buyingSelling() {
    console.log('\n💰 Step 9: B&S 데이터 추가...');
    await loadLookups();

    const bsRecords = [];

    /**
     * B&S 파일 구조 (raw mode):
     * row0: "BUYING AND SELLING REPORT"
     * row1: 담당 | 차장 | 사장
     * row3: DATE: ...
     * row4: (header group 1) DATE | DESCRIPTION OF GOODS | BUYING AMOUNT | SELLING AMOUNT
     * row5: (header group 2) INV NO. | ETD | ITEM | THICK. | Q'TY | FAC. | U/PRICE | AMOUNT | BUYER | U/PRICE | AMOUNT
     * row6+: data rows
     * 
     * 데이터 행 패턴: [DATE, INV_NO, ETD, ITEM_CODE, ITEM_DESC, QTY, FAC, BUY_UPRICE, BUY_AMT, BUYER, SELL_UPRICE, SELL_AMT]
     */
    function parseBsSheet(wb, sheetName, region, category) {
        const raw = sheetToRawRows(wb, sheetName);
        if (raw.length < 7) return;

        // Find header row (contains INV NO. or DATE + ITEM)
        let headerIdx = -1;
        for (let i = 0; i < Math.min(10, raw.length); i++) {
            const rowStr = raw[i].map(c => str(c).toUpperCase()).join('|');
            if (rowStr.includes('INV') && rowStr.includes('ITEM') && rowStr.includes('QTY')) {
                headerIdx = i;
                break;
            }
        }
        if (headerIdx < 0) {
            // Try alternate: look for row with DATE, ITEM, Q'TY
            for (let i = 0; i < Math.min(10, raw.length); i++) {
                const rowStr = raw[i].map(c => str(c).toUpperCase()).join('|');
                if ((rowStr.includes('DATE') || rowStr.includes('INV')) && rowStr.includes('AMOUNT')) {
                    headerIdx = i;
                    break;
                }
            }
        }
        if (headerIdx < 0) return;

        const headers = raw[headerIdx].map(c => str(c).toUpperCase());
        // Find column indices
        const fi = (...names) => {
            for (const n of names) {
                const idx = headers.findIndex(h => h.includes(n.toUpperCase()));
                if (idx >= 0) return idx;
            }
            return -1;
        };

        const iInv = fi('INV');
        const iItem = fi('ITEM');
        const iQty = fi("Q'TY", 'QTY');
        const iFac = fi('FAC');

        // BUYING U/PRICE and AMOUNT come before BUYER/SELLER columns
        // SELLING U/PRICE and AMOUNT come after
        // Find AMOUNT columns (there should be 2: buying and selling)
        const amountIndices = [];
        const upriceIndices = [];
        for (let i = 0; i < headers.length; i++) {
            if (headers[i].includes('AMOUNT')) amountIndices.push(i);
            if (headers[i].includes('U/PRICE') || headers[i].includes('PRICE')) upriceIndices.push(i);
        }

        const iBuyAmt = amountIndices[0] ?? -1;
        const iSellAmt = amountIndices[1] ?? -1;
        const iBuyPrice = upriceIndices[0] ?? -1;
        const iSellPrice = upriceIndices[1] ?? -1;
        const iBuyer = fi('BUYER', 'FAC');

        let count = 0;
        for (let i = headerIdx + 1; i < raw.length; i++) {
            const r = raw[i];
            if (!r || r.length < 5) continue;

            const inv = str(r[iInv] ?? '');
            const item = iItem >= 0 ? str(r[iItem] ?? '') : '';
            const qty = iQty >= 0 ? num(r[iQty]) : 0;
            const fac = iFac >= 0 ? str(r[iFac] ?? '') : '';
            const buyAmt = iBuyAmt >= 0 ? num(r[iBuyAmt]) : 0;
            const sellAmt = iSellAmt >= 0 ? num(r[iSellAmt]) : 0;
            const buyPrice = iBuyPrice >= 0 ? num(r[iBuyPrice]) : 0;
            const sellPrice = iSellPrice >= 0 ? num(r[iSellPrice]) : 0;
            const buyer = iBuyer >= 0 ? str(r[iBuyer] ?? '') : '';

            // Skip sub-total, plan rows, empty rows
            if (!inv && !item && buyAmt === 0 && sellAmt === 0) continue;
            if (str(r[0]).includes('SUB-TOTAL') || str(r[0]).includes('PLAN') || str(r[1]).includes('SUB-TOTAL')) continue;
            if (buyAmt === 0 && sellAmt === 0) continue;

            // Determine brand from item code
            let brand = 'MK';
            const itemUpper = item.toUpperCase();
            if (itemUpper.includes('COACH') || itemUpper.includes('COH')) brand = 'COACH';
            else if (itemUpper.includes('KS ') || itemUpper.startsWith('KS')) brand = 'KS';

            bsRecords.push({
                record_type: 'OFFICIAL',
                region,
                category,
                brand,
                supplier_name: (fac || buyer || '').substring(0, 200) || null,
                total_lines: qty > 0 ? 1 : 0,
                buying_amount: buyAmt,
                selling_amount: sellAmt,
                currency: 'USD',
                approval_status: 'DRAFT',
                notes: inv ? `INV: ${inv}` : null,
            });
            count++;
        }
        return count;
    }

    // 경리 B&S 파일
    const bsFiles = [
        { file: '경리/BUYING AND SELLING 베트남.xlsx', region: 'VIETNAM' },
        { file: '경리/BUYING AND SELLING 한국.xlsx', region: 'KOREA' },
    ];

    for (const { file, region } of bsFiles) {
        const fp = path.join(RAW_DIR, file);
        if (!fs.existsSync(fp)) continue;
        const wb = readExcel(fp);
        if (!wb) continue;

        for (const sn of wb.SheetNames) {
            const isSample = sn.toUpperCase().includes('SAMPLE');
            const cnt = parseBsSheet(wb, sn, region, isSample ? 'SAMPLE' : 'BULK');
            console.log(`    ${file} [${sn}]: ${cnt || 0}건`);
        }
    }

    // 출고팀 B&S
    const shipBsFiles = [
        '출고/바잉엔 셀링 자동화를 위한 바잉엔셀링 양식.xlsx',
        '출고/2. 베트남 바잉앤셀링/베트남 바잉앤셀링 BUYING AND SELLING REPORT FEBRUARY 2026 (1).xlsx',
    ];

    for (const f of shipBsFiles) {
        const fp = path.join(RAW_DIR, f);
        if (!fs.existsSync(fp)) continue;
        const wb = readExcel(fp);
        if (!wb) continue;

        for (const sn of wb.SheetNames) {
            const isVN = f.includes('베트남') || sn.includes('VN');
            const isSample = f.includes('샘플') || sn.toUpperCase().includes('SAMPLE');
            const cnt = parseBsSheet(wb, sn, isVN ? 'VIETNAM' : 'KOREA', isSample ? 'SAMPLE' : 'BULK');
            console.log(`    ${path.basename(f)} [${sn}]: ${cnt || 0}건`);
        }
    }

    // 출고 샘플 B&S (다른 형식 - 이미 헤더가 첫 행에 있는 형태)
    const sampleBsPath = path.join(RAW_DIR, '출고/1. 샘플 바잉앤셀링/샘플 바잉앤셀링 BUYING AND SELLING (2022.02~) 다은-샘플.xlsx');
    if (fs.existsSync(sampleBsPath)) {
        const wb = readExcel(sampleBsPath);
        if (wb) {
            for (const sn of wb.SheetNames) {
                if (sn === 'B&S REPORT' || sn.includes('REPORT')) {
                    const cnt = parseBsSheet(wb, sn, 'KOREA', 'SAMPLE');
                    console.log(`    샘플 B&S [${sn}]: ${cnt || 0}건`);
                }
            }
        }
    }

    console.log(`  총 ${bsRecords.length}건`);
    const cnt = await supabaseInsert('buying_selling', bsRecords);
    console.log(`  ✅ B&S ${cnt}건 추가`);
}

// ═══════════════════════════════════════════════════════════════
// STEP 10: Projection 데이터
// ═══════════════════════════════════════════════════════════════
async function step10_projections() {
    console.log('\n📊 Step 10: Projection 데이터...');
    await loadLookups();

    const projPath = path.join(RAW_DIR, 'mk 오더/MK 오더팀 - PROJECTION.xlsx');
    if (!fs.existsSync(projPath)) {
        console.log('  ⚠ PROJECTION 파일 없음, 스킵');
        return;
    }

    const wb = readExcel(projPath);
    if (!wb) return;

    /**
     * PROJECTION 파일 구조 (raw mode):
     * row0: "<MK TRANS'26 PROJECTION> - OUTLET"
     * row1: Bom Material Name | Color | Total Q'ty | D1 | D2 | REMARK
     * row2+: data rows (product name | color | total qty | division qtys | remark)
     * 
     * 시트명에서 시즌 추출: "TR'26 HB" → TR26-MK
     */
    const projRecords = [];

    for (const sn of wb.SheetNames) {
        const raw = sheetToRawRows(wb, sn);
        if (raw.length < 3) continue;

        // 시즌 코드 추출 (시트명 또는 row0에서)
        const titleRow = str(raw[0]?.[0] || sn);
        let seasonCode = null;
        if (titleRow.includes("TR'26") || titleRow.includes('TRANS')) seasonCode = 'TR26-MK';
        else if (titleRow.includes("FA'26") || titleRow.includes('FALL')) seasonCode = 'FA26-MK';
        else if (titleRow.includes("SP'26") || titleRow.includes('SPRING')) seasonCode = 'SP26-MK';
        else if (titleRow.includes("RS'26") || titleRow.includes('RESORT')) seasonCode = 'RS26-MK';
        else if (titleRow.includes("HO'26") || titleRow.includes('HOLIDAY')) seasonCode = 'HO26-MK';
        else if (titleRow.includes("SP'27")) seasonCode = 'SP27-MK';
        else seasonCode = 'TR26-MK'; // default

        const seasonId = findSeason(seasonCode);
        if (!seasonId) continue;

        // Projection type from title
        let projType = 'BLANKET';
        if (titleRow.includes('OUTLET')) projType = 'MTO';
        else if (titleRow.includes('VMI')) projType = 'VMI';
        else if (titleRow.includes('GAORDER') || titleRow.includes('GA')) projType = 'GAORDER';
        else if (titleRow.includes('ACTUAL')) projType = 'ACTUAL';

        // Find header row
        let headerIdx = -1;
        for (let i = 0; i < Math.min(5, raw.length); i++) {
            const rowStr = raw[i].map(c => str(c).toUpperCase()).join('|');
            if (rowStr.includes('MATERIAL') || rowStr.includes('COLOR') || rowStr.includes('QTY')) {
                headerIdx = i;
                break;
            }
        }
        if (headerIdx < 0) headerIdx = 1; // default

        const headers = raw[headerIdx].map(c => str(c).toUpperCase());
        const iName = headers.findIndex(h => h.includes('MATERIAL') || h.includes('BOM') || h.includes('NAME'));
        const iColor = headers.findIndex(h => h.includes('COLOR'));
        const iTotal = headers.findIndex(h => h.includes('TOTAL') || h.includes("Q'TY"));
        const iRemark = headers.findIndex(h => h.includes('REMARK'));

        for (let i = headerIdx + 1; i < raw.length; i++) {
            const r = raw[i];
            const name = iName >= 0 ? str(r[iName]) : '';
            const color = iColor >= 0 ? str(r[iColor]) : '';
            const totalQty = iTotal >= 0 ? num(r[iTotal]) : 0;
            const remark = iRemark >= 0 ? str(r[iRemark]) : '';

            if (!name && !color && totalQty === 0) continue;
            if (totalQty <= 0) continue;

            projRecords.push({
                brand: 'MK',
                season_id: seasonId,
                product_id: findProduct(name) || null,
                color_id: findColor(color, 'MK') || null,
                projection_type: projType,
                projected_quantity: totalQty,
                unit: 'M',
                plan_month: null,
                source_file: 'MK 오더팀 - PROJECTION.xlsx',
                notes: remark || `시트: ${sn}`,
            });
        }
        console.log(`    [${sn}]: ${projRecords.length}건`);
    }

    console.log(`  총 ${projRecords.length}건`);
    const cnt = await supabaseInsert('projections', projRecords);
    console.log(`  ✅ Projection ${cnt}건 추가`);
}

// ═══════════════════════════════════════════════════════════════
// MAIN
// ═══════════════════════════════════════════════════════════════
async function main() {
    console.log('🚀 솔토 ERP 전체 시드 시작');
    console.log(`  모드: ${DRY_RUN ? 'DRY RUN (DB 미반영)' : 'LIVE (DB 반영)'}`);
    if (STEP_ONLY) console.log(`  단계: ${STEP_ONLY}만 실행`);
    console.log(`  RAW_DIR: ${RAW_DIR}`);
    console.log(`  Supabase: ${SUPABASE_URL}`);

    const steps = {
        '1': step1_seasons,
        '2': step2_factories,
        '3': step3_products,
        '4': step4_colors,
        '5': step5_orderLines,
        '6': step6_purchaseOrders,
        '7': step7_developmentRecords,
        '8': step8_fileAttachments,
        '9': step9_buyingSelling,
        '10': step10_projections,
    };

    try {
        if (STEP_ONLY) {
            if (steps[STEP_ONLY]) {
                await steps[STEP_ONLY]();
            } else {
                console.log(`❌ 알 수 없는 단계: ${STEP_ONLY}`);
            }
        } else {
            for (const [num, fn] of Object.entries(steps)) {
                await fn();
            }
        }

        console.log('\n\n✅ 전체 시드 완료!');

        // 최종 카운트
        if (!DRY_RUN) {
            console.log('\n📊 최종 DB 현황:');
            for (const tbl of ['seasons', 'factories', 'products', 'colors', 'order_lines', 'purchase_orders', 'development_records', 'file_attachments', 'buying_selling', 'projections']) {
                try {
                    const res = await fetch(`${SUPABASE_URL}/rest/v1/${tbl}?select=id&limit=0`, {
                        method: 'HEAD',
                        headers: {
                            'apikey': SUPABASE_KEY,
                            'Authorization': `Bearer ${SUPABASE_KEY}`,
                            'Prefer': 'count=exact',
                        }
                    });
                    const count = res.headers.get('content-range')?.split('/')[1] || '?';
                    console.log(`  ${tbl}: ${count}건`);
                } catch (e) {
                    console.log(`  ${tbl}: 조회 실패`);
                }
            }
        }
    } catch (e) {
        console.error(`\n❌ 오류: ${e.message}`);
        console.error(e.stack);
        process.exit(1);
    }
}

main();
