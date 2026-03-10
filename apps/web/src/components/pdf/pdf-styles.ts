import { StyleSheet, Font } from '@react-pdf/renderer';

// 기본 폰트 등록 (한글 지원을 위해 Noto Sans KR 사용)
Font.register({
    family: 'NotoSansKR',
    fonts: [
        {
            src: 'https://cdn.jsdelivr.net/gh/spoqa/spoqa-han-sans@latest/Subset/SpoqaHanSansNeo/SpoqaHanSansNeo-Regular.ttf',
            fontWeight: 'normal',
        },
        {
            src: 'https://cdn.jsdelivr.net/gh/spoqa/spoqa-han-sans@latest/Subset/SpoqaHanSansNeo/SpoqaHanSansNeo-Bold.ttf',
            fontWeight: 'bold',
        },
    ],
});

export const COMPANY_INFO = {
    name: 'SOLTO CO., LTD.',
    nameKo: '(주)솔토',
    address: '서울특별시 중구 을지로 100',
    addressEn: '100, Eulji-ro, Jung-gu, Seoul, Korea',
    tel: '+82-2-0000-0000',
    fax: '+82-2-0000-0001',
    email: 'info@solto.co.kr',
    bankName: 'Kookmin Bank',
    bankAccount: '000-00-0000-000',
    swiftCode: 'CZNBKRSE',
} as const;

export const pdfStyles = StyleSheet.create({
    page: {
        fontFamily: 'NotoSansKR',
        fontSize: 8,
        padding: 30,
        paddingBottom: 50,
    },
    // Header
    headerRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 15,
    },
    title: {
        fontSize: 16,
        fontWeight: 'bold',
        textAlign: 'center',
        marginBottom: 10,
        textTransform: 'uppercase',
        letterSpacing: 2,
    },
    companyName: {
        fontSize: 11,
        fontWeight: 'bold',
        marginBottom: 2,
    },
    infoText: {
        fontSize: 7,
        color: '#333',
        marginBottom: 1,
    },
    // Info boxes
    infoSection: {
        flexDirection: 'row',
        marginBottom: 10,
        gap: 10,
    },
    infoBox: {
        flex: 1,
        border: '1px solid #999',
        padding: 6,
    },
    infoLabel: {
        fontSize: 7,
        fontWeight: 'bold',
        color: '#555',
        marginBottom: 1,
    },
    infoValue: {
        fontSize: 8,
        marginBottom: 2,
    },
    // Table
    table: {
        marginTop: 5,
    },
    tableHeader: {
        flexDirection: 'row',
        backgroundColor: '#f0f0f0',
        borderTop: '1px solid #333',
        borderBottom: '1px solid #333',
        paddingVertical: 4,
    },
    tableRow: {
        flexDirection: 'row',
        borderBottom: '0.5px solid #ccc',
        paddingVertical: 3,
        minHeight: 16,
    },
    tableCell: {
        fontSize: 7,
        paddingHorizontal: 3,
    },
    tableCellRight: {
        fontSize: 7,
        paddingHorizontal: 3,
        textAlign: 'right',
    },
    tableCellCenter: {
        fontSize: 7,
        paddingHorizontal: 3,
        textAlign: 'center',
    },
    tableHeaderCell: {
        fontSize: 7,
        fontWeight: 'bold',
        paddingHorizontal: 3,
        textAlign: 'center',
    },
    // Footer / Totals
    totalRow: {
        flexDirection: 'row',
        borderTop: '1.5px solid #333',
        paddingVertical: 4,
        backgroundColor: '#fafafa',
    },
    totalLabel: {
        fontSize: 8,
        fontWeight: 'bold',
        paddingHorizontal: 3,
    },
    totalValue: {
        fontSize: 8,
        fontWeight: 'bold',
        paddingHorizontal: 3,
        textAlign: 'right',
    },
    // Signature
    signatureSection: {
        marginTop: 30,
        flexDirection: 'row',
        justifyContent: 'space-between',
    },
    signatureBox: {
        width: '40%',
        borderTop: '1px solid #333',
        paddingTop: 5,
        textAlign: 'center',
    },
    signatureLabel: {
        fontSize: 7,
        color: '#555',
    },
    // Bank info
    bankSection: {
        marginTop: 15,
        padding: 8,
        border: '1px solid #ccc',
        backgroundColor: '#fafafa',
    },
    bankTitle: {
        fontSize: 8,
        fontWeight: 'bold',
        marginBottom: 3,
    },
    // Notes
    notesSection: {
        marginTop: 10,
        padding: 6,
        border: '0.5px solid #ccc',
    },
    notesTitle: {
        fontSize: 7,
        fontWeight: 'bold',
        marginBottom: 2,
    },
    notesText: {
        fontSize: 7,
        color: '#333',
    },
    // Page number
    pageNumber: {
        position: 'absolute',
        bottom: 20,
        right: 30,
        fontSize: 7,
        color: '#999',
    },
});

/** 숫자 포맷 (소수점 2자리, 천단위 콤마) */
export function fmtNum(n: number | null | undefined, decimals = 2): string {
    if (n == null || isNaN(n)) return '-';
    return n.toLocaleString('en-US', {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
    });
}

/** 날짜 포맷 (YYYY.MM.DD) */
export function fmtDate(d: string | null | undefined): string {
    if (!d) return '-';
    const date = new Date(d);
    if (isNaN(date.getTime())) return '-';
    return `${date.getFullYear()}.${String(date.getMonth() + 1).padStart(2, '0')}.${String(date.getDate()).padStart(2, '0')}`;
}
