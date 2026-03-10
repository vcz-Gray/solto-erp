import XLSX from 'xlsx';
import fs from 'fs';
import path from 'path';

const RAW_DIR = 'documents/raw';

function readExcel(filePath) {
    try {
        const wb = XLSX.readFile(filePath);
        const result = {};
        for (const sheetName of wb.SheetNames) {
            const ws = wb.Sheets[sheetName];
            result[sheetName] = XLSX.utils.sheet_to_json(ws, { defval: '' });
        }
        return result;
    } catch (e) {
        console.error(`Error reading ${filePath}: ${e.message}`);
        return null;
    }
}

function printSheet(label, data, maxRows = 30) {
    console.log(`\n${'='.repeat(80)}`);
    console.log(`📄 ${label}`);
    console.log(`${'='.repeat(80)}`);
    if (!data) { console.log('  (failed to read)'); return; }
    for (const [sheetName, rows] of Object.entries(data)) {
        console.log(`\n  📋 Sheet: "${sheetName}" (${rows.length} rows)`);
        if (rows.length > 0) {
            console.log(`  Columns: ${Object.keys(rows[0]).join(' | ')}`);
            const show = rows.slice(0, maxRows);
            for (const row of show) {
                console.log(`  ${JSON.stringify(row)}`);
            }
            if (rows.length > maxRows) console.log(`  ... (${rows.length - maxRows} more rows)`);
        }
    }
}

// 1. MK 오더팀 파일들
console.log('\n\n🔷🔷🔷 MK 오더팀 파일들 🔷🔷🔷');

const mkOrderFiles = [
    'mk 오더/MK 오더팀 - 발주서.xls',
    'mk 오더/MK 오더팀 - 씨원 오더리스트.xlsm',
    'mk 오더/MK 오더팀 - 유성 오더리스트.xlsx',
    'mk 오더/MK 오더팀 - 업체별 파일.xlsx',
    'mk 오더/MK 오더팀 - 위클리.xlsx',
    'mk 오더/MK 오더팀 - PI.xls',
    'mk 오더/MK 오더팀 - PROJECTION.xlsx',
    'mk 오더/MK 오더팀 - 샘플 라벨.xlsx',
    'mk 오더/MK 오더팀 - 샘플 인보이스.xls',
    'mk 오더/MK 오더팀 - 사장님 현황보고 파일 (일일 마감).xlsx',
    'mk 오더/◆MK 오더팀 - 각 파일에 대한 설명◆.xlsx',
];

for (const f of mkOrderFiles) {
    const fp = path.join(RAW_DIR, f);
    if (fs.existsSync(fp)) {
        printSheet(f, readExcel(fp));
    } else {
        console.log(`\n  ❌ File not found: ${fp}`);
    }
}

// 2. 출고팀 파일들
console.log('\n\n🔷🔷🔷 출고팀 파일들 🔷🔷🔷');

const shipmentFiles = [
    '출고/바잉엔 셀링 자동화를 위한 바잉엔셀링 양식.xlsx',
    '출고/바잉엔 셀링 자동화를 위한 위클리 양식.xlsx',
    '출고/A1 구현 26.02.27.xlsx',
    '출고/A1 구현을 위한 설명.xlsx',
];

for (const f of shipmentFiles) {
    const fp = path.join(RAW_DIR, f);
    if (fs.existsSync(fp)) {
        printSheet(f, readExcel(fp));
    } else {
        console.log(`\n  ❌ File not found: ${fp}`);
    }
}

// 3. 경리 파일들
console.log('\n\n🔷🔷🔷 경리 파일들 🔷🔷🔷');

const accountingFiles = [
    '경리/BUYING AND SELLING 베트남.xlsx',
    '경리/BUYING AND SELLING 한국.xlsx',
    '경리/물품대 복사본.xlsx',
    '경리/예시.xlsx',
];

for (const f of accountingFiles) {
    const fp = path.join(RAW_DIR, f);
    if (fs.existsSync(fp)) {
        printSheet(f, readExcel(fp));
    } else {
        console.log(`\n  ❌ File not found: ${fp}`);
    }
}

// 4. 코치 오더 파일들
console.log('\n\n🔷🔷🔷 코치 오더 파일들 🔷🔷🔷');

const coachOrderFiles = [
    '코치 오더/AI 문의.xlsx',
    '코치 오더/COACH 오더수주 AI활용가능 문의.xlsx',
];

for (const f of coachOrderFiles) {
    const fp = path.join(RAW_DIR, f);
    if (fs.existsSync(fp)) {
        printSheet(f, readExcel(fp));
    } else {
        console.log(`\n  ❌ File not found: ${fp}`);
    }
}

// 5. 코치 오더 하위 폴더
const coachSubDirs = ['데이터 추출관련', '데일리 보고관련', '오더 정리관련'];
for (const sub of coachSubDirs) {
    const dir = path.join(RAW_DIR, '코치 오더', sub);
    if (fs.existsSync(dir)) {
        const files = fs.readdirSync(dir).filter(f => /\.(xlsx?|xlsm|csv)$/i.test(f));
        for (const f of files) {
            printSheet(`코치 오더/${sub}/${f}`, readExcel(path.join(dir, f)));
        }
    }
}

// 6. 출고 하위 폴더
const shipSubDirs = ['1. 샘플 바잉앤셀링', '2. 베트남 바잉앤셀링', '3. 전사지 파일', '5. 시몬느 거래명세표', '6. 시몬느 출고예정 리스트', '7. 풍국 출고예정 리스트', '8. 전사지 인보이스,패킹리스트,contract file'];
for (const sub of shipSubDirs) {
    const dir = path.join(RAW_DIR, '출고', sub);
    if (fs.existsSync(dir)) {
        const files = fs.readdirSync(dir).filter(f => /\.(xlsx?|xlsm|csv)$/i.test(f));
        for (const f of files) {
            printSheet(`출고/${sub}/${f}`, readExcel(path.join(dir, f)));
        }
    }
}

// 7. MK 개발팀 하위 폴더
const mkDevDirs = ['1. PO 분석 자동화', '2. MK Comment 자동 정리', '3. 라벨 자동 생성', '4. 개발 및 컨펌 이력TEST 관련 통합 조회 시스템', '5. 도안 검색비교'];
for (const sub of mkDevDirs) {
    const dir = path.join(RAW_DIR, 'MK 개발팀', sub);
    if (fs.existsSync(dir)) {
        const files = fs.readdirSync(dir).filter(f => /\.(xlsx?|xlsm|csv)$/i.test(f));
        for (const f of files) {
            printSheet(`MK 개발팀/${sub}/${f}`, readExcel(path.join(dir, f)));
        }
    }
}

// 8. 코치 개발팀 하위 폴더
const coachDevDirs = ['1. 라벨자동생성', '2. 자료정리자동화', '3. 포토샵 정보 자동화', '4. 인보이스 자동화', '5. 테스트 관련'];
for (const sub of coachDevDirs) {
    const dir = path.join(RAW_DIR, '코치 개발팀', sub);
    if (fs.existsSync(dir)) {
        const files = fs.readdirSync(dir).filter(f => /\.(xlsx?|xlsm|csv)$/i.test(f));
        for (const f of files) {
            printSheet(`코치 개발팀/${sub}/${f}`, readExcel(path.join(dir, f)));
        }
    }
}

// 9. 인터뷰 엑셀
const interviewExcel = path.join(RAW_DIR, '인터뷰/AI_도입_필요업무.xlsx');
if (fs.existsSync(interviewExcel)) {
    printSheet('인터뷰/AI_도입_필요업무.xlsx', readExcel(interviewExcel));
}

// 10. MK 개발팀 메인 엑셀
const mkDevMain = path.join(RAW_DIR, 'MK 개발팀/MK 개발팀 AI 적용 가능 업무 정리.xlsx');
if (fs.existsSync(mkDevMain)) {
    printSheet('MK 개발팀/MK 개발팀 AI 적용 가능 업무 정리.xlsx', readExcel(mkDevMain));
}

console.log('\n\n✅ Done parsing all Excel files.');
