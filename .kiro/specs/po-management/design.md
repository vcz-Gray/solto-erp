# Design Document — SPEC-02 PO 관리 + PO 파싱 엔진

## Overview

솔토 ERP의 PO(Purchase Order) 관리 및 파싱 엔진을 구축한다. 20~30개 봉제업체에서 PDF/XLS/XLSX/이메일/이미지 등 다양한 형식으로 수신되는 PO를 자동 수집·파싱하고, Description 정규화 엔진과 연동하여 제품을 자동 매칭한 뒤, 담당자 확인을 거쳐 OrderLine을 생성하는 전체 파이프라인을 구현한다.

### 핵심 목표

- PO 수집 자동화: Gmail API 자동 수집 + 수동 업로드
- 3단계 파싱 엔진: 템플릿 기반(SheetJS) → LLM 동적(OpenAI/Claude) → OCR(Google Vision + LLM)
- Coach RMS 53열 표준 파싱 우선 구축 → MK 업체별 자유양식 확장
- Description 정규화 엔진 연동으로 제품/칼라 자동 매칭
- 파싱 결과 확인·수정·승인 워크플로우 → OrderLine 자동 생성
- 파일 중앙 저장소: Supabase Storage 기반 원본 보존, 미리보기, 버전 관리

### 기술 스택

- **프론트엔드**: Next.js 14+ (App Router) + shadcn/ui + TanStack Table
- **파싱 엔진**: SheetJS (Excel), pdf-parse (PDF 텍스트 추출), react-pdf (PDF 미리보기)
- **LLM API**: OpenAI GPT-4 / Anthropic Claude (Supabase Edge Functions 경유)
- **OCR**: Google Vision API (Supabase Edge Functions 경유)
- **스토리지**: Supabase Storage (PO 원본 파일)
- **백엔드**: Supabase (PostgreSQL + Auth + RLS) + Edge Functions
- **폼/검증**: React Hook Form + Zod
- **정규화**: packages/shared/src/utils/normalization.ts (기존)

### 설계 원칙

1. **Coach 선 구축 → MK 확장**: Coach RMS 53열 고정 구조 파싱 우선, MK 자유양식은 LLM 기반으로 확장
2. **3단계 파싱 폴백**: 템플릿 → LLM → OCR 순서로 자동 전환, 최종 실패 시 수동 처리
3. **신뢰도 기반 워크플로우**: 파싱 신뢰도에 따라 자동 승인 / 확인 필요 / 수동 처리 분류
4. **원본 보존**: 모든 PO 원본 파일을 Supabase Storage에 보존, soft delete만 허용
5. **감사 추적**: 모든 파싱·수정·승인 이력을 po_parse_history에 기록
6. **SPEC-01 UI 패턴 준수**: shadcn/ui 컴포넌트, Toast, Confirmation Dialog, Skeleton 등 동일 패턴

## Architecture

### 전체 아키텍처

```mermaid
graph TB
    subgraph "External Sources"
        GMAIL[Gmail API<br/>PO 이메일 자동 수집]
        UPLOAD[수동 업로드<br/>PDF/XLS/XLSX/IMG]
        RMS[Coach RMS<br/>53열 Excel 다운로드]
    end

    subgraph "apps/web (Next.js 14 App Router)"
        PO_PAGES["PO Pages<br/>목록/업로드/상세/리뷰/템플릿"]
        FILE_PAGES["File Pages<br/>파일 관리"]
        PO_SA[Server Actions<br/>po.ts / files.ts]
        PO_COMP[Components<br/>POUpload / ParseReview<br/>FilePreview / TemplateEditor]
    end

    subgraph "Supabase Edge Functions"
        EF_GMAIL[gmail-collector<br/>Gmail API 폴링]
        EF_LLM[llm-parser<br/>LLM 동적 파싱]
        EF_OCR[ocr-parser<br/>Google Vision + LLM]
    end

    subgraph "Parse Engine (packages/shared)"
        TPL_PARSER[Template Parser<br/>SheetJS 기반]
        COACH_PARSER[Coach RMS Parser<br/>53열 고정 구조]
        NORM_ENGINE[Normalization Engine<br/>토큰 분해 + Jaccard]
        SERIALIZER[PO Line Serializer<br/>JSON 직렬화/역직렬화]
    end

    subgraph "Supabase"
        STORAGE[(Storage<br/>/po/{year}/{month}/)]
        DB[(PostgreSQL)]
        AUTH[Auth + RLS]
    end

    GMAIL --> EF_GMAIL
    UPLOAD --> PO_SA
    RMS --> PO_SA

    EF_GMAIL --> STORAGE
    EF_GMAIL --> DB
    PO_SA --> STORAGE
    PO_SA --> DB

    PO_SA --> TPL_PARSER
    PO_SA --> COACH_PARSER
    PO_SA --> NORM_ENGINE
    EF_LLM --> DB
    EF_OCR --> DB

    TPL_PARSER --> DB
    COACH_PARSER --> DB
    NORM_ENGINE --> DB

    PO_PAGES --> PO_SA
    FILE_PAGES --> PO_SA
    PO_COMP --> PO_SA
```

### 라우트 구조

```
apps/web/src/app/(protected)/
├── po/
│   ├── page.tsx              # PO 목록 (G-14) — 상태별 필터, 검색, 페이지네이션
│   ├── upload/page.tsx       # PO 업로드 (G-02) — 드래그앤드롭, 메타데이터 입력
│   ├── [id]/page.tsx         # PO 상세 (G-15) — 헤더 정보, OrderLine 목록, 파싱 이력
│   ├── [id]/review/page.tsx  # 파싱 결과 확인 (G-08) — 좌우 분할, 인라인 편집, 승인
│   └── templates/page.tsx    # 파싱 템플릿 관리 (G-03) — CRUD, 필드 매핑 UI
├── files/page.tsx            # 파일 관리 (AE-06) — 검색, 필터, 버전 이력
```

### PO 파싱 파이프라인 데이터 흐름

```mermaid
sequenceDiagram
    participant U as 사용자/Gmail
    participant SA as Server Action
    participant ST as Supabase Storage
    participant PE as Parse Engine
    participant NE as Normalization Engine
    participant EF as Edge Function (LLM/OCR)
    participant DB as PostgreSQL

    U->>SA: PO 파일 업로드/수신
    SA->>ST: 파일 저장 (/po/{year}/{month}/)
    SA->>DB: purchase_orders INSERT (status=RECEIVED)
    SA->>DB: file_attachments INSERT

    SA->>PE: 1단계: 템플릿 기반 파싱
    alt 활성 템플릿 존재
        PE->>DB: po_parse_templates 조회
        PE->>PE: SheetJS/pdf-parse로 데이터 추출
        PE->>DB: po_parse_lines INSERT (raw + parsed)
        PE->>DB: po_parse_history INSERT
        alt 실패율 < 30%
            PE->>DB: status=PARSED, parse_method=TEMPLATE
        else 실패율 >= 30%
            PE->>EF: 2단계로 전환
        end
    else 템플릿 없음
        PE->>EF: 2단계로 전환
    end

    EF->>EF: LLM 프롬프트 + 텍스트 전송
    EF->>DB: po_parse_lines INSERT/UPDATE
    EF->>DB: status=PARSED, parse_method=LLM

    SA->>NE: Description 정규화 실행
    NE->>DB: token_dictionary 조회
    NE->>DB: product_aliases Jaccard 매칭
    NE->>DB: po_parse_lines UPDATE (matched_product_id, confidence)

    U->>SA: 파싱 결과 확인/수정/승인
    SA->>DB: po_parse_lines UPDATE (line_status=APPROVED)
    SA->>DB: order_lines INSERT (OrderLine 생성)
    SA->>DB: purchase_orders UPDATE (status=CONFIRMED)
    SA->>DB: po_parse_history INSERT (APPROVED)
```

### PO 상태 머신

```mermaid
stateDiagram-v2
    [*] --> RECEIVED: PO 수신 (업로드/Gmail)
    RECEIVED --> PARSING: 파싱 시작
    PARSING --> PARSED: 파싱 완료
    PARSING --> RECEIVED: 파싱 실패 (수동 처리)
    PARSED --> CONFIRMED: 전체/선택 승인
    PARSED --> RECEIVED: 전체 거부 (재파싱)
    CONFIRMED --> [*]
    PARSED --> REJECTED: 거부
    REJECTED --> [*]
```

## Components and Interfaces

### 1. PO 파싱 엔진 (packages/shared 확장)

#### 1.1 PO 타입 정의

```typescript
// packages/shared/src/types/po.ts

import type { Brand } from './master-data';

export type POStatus = 'RECEIVED' | 'PARSING' | 'PARSED' | 'CONFIRMED' | 'REJECTED';
export type ParseMethod = 'TEMPLATE' | 'LLM' | 'OCR' | 'MANUAL';
export type POSourceType = 'EMAIL' | 'UPLOAD' | 'RMS';
export type POFileFormat = 'PDF' | 'XLS' | 'XLSX' | 'CSV' | 'IMG';
export type ParseLineStatus = 'PARSED' | 'MODIFIED' | 'APPROVED' | 'REJECTED';
export type ParseAction = 'PARSED' | 'REPARSED' | 'MODIFIED' | 'APPROVED' | 'REJECTED';

export interface PurchaseOrder {
    id: string;
    po_number: string;
    supplier_id: string | null;
    season_id: string | null;
    brand: Brand;
    received_date: string;
    po_date: string | null;
    source_type: POSourceType;
    source_email_id: string | null;
    parse_method: ParseMethod | null;
    parse_confidence: number | null;
    status: POStatus;
    confirmed_by: string | null;
    confirmed_at: string | null;
    total_lines: number | null;
    total_quantity: number | null;
    currency: string | null;
    notes: string | null;
    created_at: string;
    updated_at: string;
    created_by: string | null;
    updated_by: string | null;
    deleted_at: string | null;
}

export interface POParseLine {
    id: string;
    purchase_order_id: string;
    line_number: number;
    // raw 필드 (원본 값)
    raw_description: string | null;
    raw_color: string | null;
    raw_quantity: string | null;
    raw_unit_price: string | null;
    raw_unit: string | null;
    raw_delivery_date: string | null;
    raw_destination: string | null;
    raw_item_code: string | null;
    // parsed 필드 (변환된 값)
    parsed_description: string | null;
    parsed_color: string | null;
    parsed_quantity: number | null;
    parsed_unit_price: number | null;
    parsed_unit: string | null;
    parsed_delivery_date: string | null;
    parsed_destination: string | null;
    parsed_item_code: string | null;
    // 매칭 결과
    matched_product_id: string | null;
    matched_color_id: string | null;
    product_match_confidence: number | null;
    color_match_confidence: number | null;
    is_new_product: boolean;
    // 상태
    line_status: ParseLineStatus;
    modified_by: string | null;
    modified_at: string | null;
    created_at: string;
    updated_at: string;
}

export interface POParseTemplate {
    id: string;
    supplier_id: string;
    template_name: string;
    file_format: POFileFormat;
    data_start_row: number;
    header_row: number;
    field_mapping: FieldMapping;
    special_rules: SpecialRules;
    sample_file_path: string | null;
    is_active: boolean;
    version: number;
    created_at: string;
    updated_at: string;
    created_by: string | null;
    updated_by: string | null;
}

export interface FieldMapping {
    po_number?: { column: number | string; row?: number };
    description?: { column: number | string };
    color?: { column: number | string };
    quantity?: { column: number | string };
    unit_price?: { column: number | string };
    unit?: { column: number | string };
    delivery_date?: { column: number | string };
    destination?: { column: number | string };
    item_code?: { column: number | string };
    [key: string]: { column: number | string; row?: number } | undefined;
}

export interface SpecialRules {
    multi_sheet?: { mode: 'all' | 'specific'; sheets?: string[] };
    merged_cells?: { repeat_parent: boolean };
    header_pattern?: string;
    end_condition?: { empty_rows: number };
}

export interface POParseHistory {
    id: string;
    purchase_order_id: string;
    action: ParseAction;
    parse_method: ParseMethod | null;
    parse_duration_ms: number | null;
    total_lines: number | null;
    confidence_avg: number | null;
    changes: Record<string, unknown> | null;
    performed_by: string;
    performed_at: string;
}

export interface FileAttachment {
    id: string;
    entity_type: string;
    entity_id: string;
    storage_path: string;
    file_name: string;
    file_size: number;
    mime_type: string;
    version: number;
    parent_id: string | null;
    tags: string[];
    uploaded_by: string;
    uploaded_at: string;
    deleted_at: string | null;
}
```

#### 1.2 PO 파싱 엔진 인터페이스

```typescript
// packages/shared/src/parsers/types.ts

import type { POParseLine, POParseTemplate, ParseMethod } from '../types/po';

/** 파싱 결과 */
export interface ParseResult {
    success: boolean;
    method: ParseMethod;
    lines: ParsedLine[];
    failedLines: number;
    totalLines: number;
    confidence: number;
    durationMs: number;
    error?: string;
}

/** 파싱된 개별 라인 */
export interface ParsedLine {
    lineNumber: number;
    raw: RawLineData;
    parsed: ParsedLineData;
    confidence: number;
}

export interface RawLineData {
    description: string | null;
    color: string | null;
    quantity: string | null;
    unit_price: string | null;
    unit: string | null;
    delivery_date: string | null;
    destination: string | null;
    item_code: string | null;
}

export interface ParsedLineData {
    description: string | null;
    color: string | null;
    quantity: number | null;
    unit_price: number | null;
    unit: string | null;
    delivery_date: string | null; // ISO date string
    destination: string | null;
    item_code: string | null;
}

/** 파서 인터페이스 */
export interface POParser {
    parse(fileBuffer: ArrayBuffer, template?: POParseTemplate): Promise<ParseResult>;
    supports(mimeType: string): boolean;
}

/** Coach RMS 53열 파서 */
export interface CoachRMSParser extends POParser {
    parseRMS53(fileBuffer: ArrayBuffer): Promise<ParseResult>;
    extractSAPVendorNo(row: Record<string, unknown>): string | null;
    extractTCode(row: Record<string, unknown>): string | null;
    extractPCode(row: Record<string, unknown>): string | null;
}
```

#### 1.3 PO 라인 직렬화/역직렬화

```typescript
// packages/shared/src/parsers/serializer.ts

import type { POParseLine } from '../types/po';

export interface SerializedPOLine {
    line_number: number;
    raw_description: string | null;
    raw_color: string | null;
    raw_quantity: string | null;
    raw_unit_price: string | null;
    raw_unit: string | null;
    raw_delivery_date: string | null;
    raw_destination: string | null;
    raw_item_code: string | null;
    parsed_description: string | null;
    parsed_color: string | null;
    parsed_quantity: number | null;
    parsed_unit_price: number | null;
    parsed_unit: string | null;
    parsed_delivery_date: string | null;
    parsed_destination: string | null;
    parsed_item_code: string | null;
    matched_product_id: string | null;
    matched_color_id: string | null;
    product_match_confidence: number | null;
    color_match_confidence: number | null;
    is_new_product: boolean;
}

/** PO 라인을 JSON 직렬화 가능한 객체로 변환 */
export function serializePOLine(line: POParseLine): SerializedPOLine;

/** JSON 객체를 PO 라인으로 역직렬화 */
export function deserializePOLine(
    json: SerializedPOLine,
): Omit<
    POParseLine,
    | 'id'
    | 'purchase_order_id'
    | 'line_status'
    | 'modified_by'
    | 'modified_at'
    | 'created_at'
    | 'updated_at'
>;
```

### 2. Server Actions 인터페이스

```typescript
// apps/web/src/actions/po.ts

import type { ActionResult } from './types';
import type { PurchaseOrder, POParseLine, POParseHistory } from '@solto/shared/types/po';

/** PO 업로드 */
export async function uploadPO(formData: FormData): Promise<ActionResult<PurchaseOrder>>;

/** PO 파싱 시작 (수동 트리거) */
export async function startParsing(poId: string): Promise<ActionResult<void>>;

/** PO 파싱 결과 조회 */
export async function getPOParseLines(poId: string): Promise<POParseLine[]>;

/** PO 파싱 라인 수정 */
export async function updateParseLine(
    lineId: string,
    data: Partial<POParseLine>,
): Promise<ActionResult<POParseLine>>;

/** PO 라인 일괄 승인 */
export async function approveAllLines(
    poId: string,
): Promise<ActionResult<{ orderLinesCreated: number }>>;

/** PO 선택 라인 승인 */
export async function approveSelectedLines(
    poId: string,
    lineIds: string[],
): Promise<ActionResult<{ orderLinesCreated: number }>>;

/** PO 전체 거부 (재파싱) */
export async function rejectAndReparse(poId: string): Promise<ActionResult<void>>;

/** PO 목록 조회 */
export async function getPurchaseOrders(filters: POFilters): Promise<{
    data: PurchaseOrder[];
    total: number;
}>;

/** PO 상세 조회 */
export async function getPurchaseOrder(poId: string): Promise<
    PurchaseOrder & {
        supplier?: { name: string; short_name: string };
        season?: { code: string };
        parse_lines: POParseLine[];
        parse_history: POParseHistory[];
        files: FileAttachment[];
    }
>;

/** PO 파싱 이력 조회 */
export async function getPOParseHistory(poId: string): Promise<POParseHistory[]>;

export interface POFilters {
    status?: POStatus;
    brand?: Brand;
    supplier_id?: string;
    season_id?: string;
    parse_method?: ParseMethod;
    received_date_from?: string;
    received_date_to?: string;
    search?: string;
    page?: number;
    pageSize?: number;
    sortField?: string;
    sortDirection?: 'asc' | 'desc';
}
```

```typescript
// apps/web/src/actions/po-templates.ts

import type { ActionResult } from './types';
import type { POParseTemplate } from '@solto/shared/types/po';

/** 템플릿 목록 조회 */
export async function getParseTemplates(supplierId?: string): Promise<POParseTemplate[]>;

/** 템플릿 생성 */
export async function createParseTemplate(
    data: ParseTemplateCreateSchema,
): Promise<ActionResult<POParseTemplate>>;

/** 템플릿 수정 (버전 증가) */
export async function updateParseTemplate(
    id: string,
    data: ParseTemplateUpdateSchema,
): Promise<ActionResult<POParseTemplate>>;

/** 템플릿 활성/비활성 토글 */
export async function toggleTemplateActive(id: string): Promise<ActionResult<void>>;
```

```typescript
// apps/web/src/actions/files.ts

import type { ActionResult } from './types';
import type { FileAttachment } from '@solto/shared/types/po';

/** 파일 업로드 */
export async function uploadFile(formData: FormData): Promise<ActionResult<FileAttachment>>;

/** 파일 목록 조회 */
export async function getFiles(filters: FileFilters): Promise<{
    data: FileAttachment[];
    total: number;
}>;

/** 파일 버전 업로드 */
export async function uploadFileVersion(
    parentId: string,
    formData: FormData,
): Promise<ActionResult<FileAttachment>>;

/** 파일 soft delete */
export async function deleteFile(fileId: string): Promise<ActionResult<void>>;

/** 엔티티 연결 파일 조회 */
export async function getEntityFiles(
    entityType: string,
    entityId: string,
): Promise<FileAttachment[]>;

/** 파일 다운로드 URL 생성 */
export async function getFileDownloadUrl(storagePath: string): Promise<string>;

export interface FileFilters {
    entity_type?: string;
    file_name?: string;
    mime_type?: string;
    uploaded_from?: string;
    uploaded_to?: string;
    page?: number;
    pageSize?: number;
}
```

### 3. UI 컴포넌트 인터페이스

```typescript
// PO 업로드 컴포넌트
interface POUploadProps {
    onUploadComplete: (po: PurchaseOrder) => void;
}

// PO 파싱 결과 확인 (좌우 분할)
interface ParseReviewProps {
    poId: string;
    po: PurchaseOrder;
    parseLines: POParseLine[];
    fileUrl: string;
}

// 파일 미리보기 컴포넌트
interface FilePreviewProps {
    file: FileAttachment;
    downloadUrl: string;
}

// PDF 뷰어
interface PDFViewerProps {
    url: string;
    initialPage?: number;
}

// Excel 미리보기
interface ExcelPreviewProps {
    fileBuffer: ArrayBuffer;
    initialSheet?: string;
}

// 이미지 뷰어
interface ImageViewerProps {
    url: string;
    alt: string;
}

// 파싱 템플릿 에디터
interface TemplateEditorProps {
    mode: 'create' | 'edit';
    template?: POParseTemplate;
    onSave: (data: ParseTemplateCreateSchema) => Promise<void>;
}

// 필드 매핑 UI
interface FieldMappingEditorProps {
    sampleData: Record<string, unknown>[]; // 샘플 파일 데이터
    headers: string[];
    mapping: FieldMapping;
    onChange: (mapping: FieldMapping) => void;
}

// 파싱 신뢰도 배지
interface ConfidenceBadgeProps {
    confidence: number; // 0.0 ~ 1.0
    size?: 'sm' | 'md';
}

// PO 상태 배지
interface POStatusBadgeProps {
    status: POStatus;
}

// 인라인 편집 셀 (파싱 결과 테이블용)
interface ParseLineCellProps {
    value: unknown;
    field: string;
    lineId: string;
    type: 'text' | 'number' | 'date' | 'product-search' | 'color-search';
    onSave: (value: unknown) => Promise<void>;
}

// 엔티티 첨부파일 섹션
interface EntityAttachmentsProps {
    entityType: string;
    entityId: string;
    files: FileAttachment[];
    onUpload: (formData: FormData) => Promise<void>;
    onDelete: (fileId: string) => Promise<void>;
}

// 드래그앤드롭 업로드 영역
interface DropzoneProps {
    accept: Record<string, string[]>; // MIME 타입 매핑
    maxSize: number; // bytes
    multiple?: boolean;
    onDrop: (files: File[]) => void;
    children?: React.ReactNode;
}
```

### 4. Zod 스키마

```typescript
// packages/shared/src/schemas/po.schema.ts

import { z } from 'zod';

export const purchaseOrderCreateSchema = z.object({
    po_number: z.string().min(1, 'PO 번호를 입력하세요').max(100),
    supplier_id: z.string().uuid('업체를 선택하세요'),
    season_id: z.string().uuid('시즌을 선택하세요'),
    brand: z.enum(['MK', 'COACH', 'KS']),
    received_date: z.string().min(1, '수신일을 입력하세요'),
    po_date: z.string().optional().nullable(),
    currency: z.string().max(3).optional().nullable(),
    notes: z.string().optional().nullable(),
});

export const parseTemplateCreateSchema = z.object({
    supplier_id: z.string().uuid('업체를 선택하세요'),
    template_name: z.string().min(1, '템플릿명을 입력하세요').max(200),
    file_format: z.enum(['PDF', 'XLS', 'XLSX', 'CSV']),
    header_row: z.number().int().min(1, '헤더 행 번호를 입력하세요'),
    data_start_row: z.number().int().min(1, '데이터 시작 행 번호를 입력하세요'),
    field_mapping: z.record(
        z.object({
            column: z.union([z.number(), z.string()]),
            row: z.number().optional(),
        }),
    ),
    special_rules: z
        .object({
            multi_sheet: z
                .object({
                    mode: z.enum(['all', 'specific']),
                    sheets: z.array(z.string()).optional(),
                })
                .optional(),
            merged_cells: z
                .object({
                    repeat_parent: z.boolean(),
                })
                .optional(),
            header_pattern: z.string().optional(),
            end_condition: z
                .object({
                    empty_rows: z.number().int().min(1),
                })
                .optional(),
        })
        .optional(),
});

export const parseTemplateUpdateSchema = parseTemplateCreateSchema.partial();

export const parseLineUpdateSchema = z.object({
    parsed_description: z.string().optional().nullable(),
    parsed_color: z.string().optional().nullable(),
    parsed_quantity: z.number().min(0).optional().nullable(),
    parsed_unit_price: z.number().min(0).optional().nullable(),
    parsed_unit: z.string().max(5).optional().nullable(),
    parsed_delivery_date: z.string().optional().nullable(),
    parsed_destination: z.string().max(200).optional().nullable(),
    parsed_item_code: z.string().max(50).optional().nullable(),
    matched_product_id: z.string().uuid().optional().nullable(),
    matched_color_id: z.string().uuid().optional().nullable(),
});

export type PurchaseOrderCreateSchema = z.infer<typeof purchaseOrderCreateSchema>;
export type ParseTemplateCreateSchema = z.infer<typeof parseTemplateCreateSchema>;
export type ParseTemplateUpdateSchema = z.infer<typeof parseTemplateUpdateSchema>;
export type ParseLineUpdateSchema = z.infer<typeof parseLineUpdateSchema>;
```

### 5. Supabase Edge Functions 인터페이스

```typescript
// supabase/functions/gmail-collector/index.ts
interface GmailCollectorConfig {
    email_account: string;
    polling_interval_minutes: number;
    po_keywords: string[];
    allowed_mime_types: string[];
}

// supabase/functions/llm-parser/index.ts
interface LLMParseRequest {
    po_id: string;
    text_content: string;
    supplier_context: {
        supplier_name: string;
        brand: string;
        past_patterns?: string[];
    };
    output_schema: Record<string, unknown>;
}

interface LLMParseResponse {
    lines: ParsedLineData[];
    confidence: number;
    model_used: string;
}

// supabase/functions/ocr-parser/index.ts
interface OCRParseRequest {
    po_id: string;
    image_url: string;
}

interface OCRParseResponse {
    extracted_text: string;
    lines: ParsedLineData[];
    confidence: number;
}
```

## Data Models

### 신규 테이블 DDL

#### purchase_orders 테이블

```sql
-- supabase/migrations/00015_create_purchase_orders.sql

CREATE TABLE purchase_orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  po_number VARCHAR(100) NOT NULL,
  supplier_id UUID REFERENCES suppliers(id),
  season_id UUID REFERENCES seasons(id),
  brand VARCHAR(10) NOT NULL CHECK (brand IN ('MK', 'COACH', 'KS')),
  received_date DATE NOT NULL DEFAULT CURRENT_DATE,
  po_date DATE,
  source_type VARCHAR(20) NOT NULL CHECK (source_type IN ('EMAIL', 'UPLOAD', 'RMS')),
  source_email_id VARCHAR(200),
  parse_method VARCHAR(20) CHECK (parse_method IN ('TEMPLATE', 'LLM', 'OCR', 'MANUAL')),
  parse_confidence DECIMAL(3,2),
  status VARCHAR(20) NOT NULL DEFAULT 'RECEIVED'
    CHECK (status IN ('RECEIVED', 'PARSING', 'PARSED', 'CONFIRMED', 'REJECTED')),
  confirmed_by UUID REFERENCES auth.users(id),
  confirmed_at TIMESTAMPTZ,
  total_lines INTEGER,
  total_quantity DECIMAL(12,2),
  currency VARCHAR(3) DEFAULT 'USD',
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by UUID REFERENCES auth.users(id),
  updated_by UUID REFERENCES auth.users(id),
  deleted_at TIMESTAMPTZ
);

-- 조건부 유니크 (soft delete 고려)
CREATE UNIQUE INDEX uq_purchase_orders_po_supplier
  ON purchase_orders (po_number, supplier_id)
  WHERE deleted_at IS NULL;

-- 인덱스
CREATE INDEX idx_purchase_orders_brand ON purchase_orders (brand);
CREATE INDEX idx_purchase_orders_status ON purchase_orders (status);
CREATE INDEX idx_purchase_orders_supplier ON purchase_orders (supplier_id);
CREATE INDEX idx_purchase_orders_season ON purchase_orders (season_id);
CREATE INDEX idx_purchase_orders_received ON purchase_orders (received_date);

-- updated_at 자동 갱신 트리거
CREATE TRIGGER set_purchase_orders_updated_at
  BEFORE UPDATE ON purchase_orders
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- audit_logs 트리거
CREATE TRIGGER audit_purchase_orders
  AFTER INSERT OR UPDATE OR DELETE ON purchase_orders
  FOR EACH ROW EXECUTE FUNCTION log_audit();
```

#### po_parse_templates 테이블

```sql
-- supabase/migrations/00016_create_po_parse_templates.sql

CREATE TABLE po_parse_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  supplier_id UUID NOT NULL REFERENCES suppliers(id),
  template_name VARCHAR(200) NOT NULL,
  file_format VARCHAR(10) NOT NULL CHECK (file_format IN ('PDF', 'XLS', 'XLSX', 'CSV', 'IMG')),
  data_start_row INTEGER NOT NULL,
  header_row INTEGER NOT NULL,
  field_mapping JSONB NOT NULL DEFAULT '{}',
  special_rules JSONB NOT NULL DEFAULT '{}',
  sample_file_path TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  version INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by UUID REFERENCES auth.users(id),
  updated_by UUID REFERENCES auth.users(id)
);

CREATE INDEX idx_po_parse_templates_supplier_active
  ON po_parse_templates (supplier_id, is_active);

CREATE TRIGGER set_po_parse_templates_updated_at
  BEFORE UPDATE ON po_parse_templates
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
```

#### po_parse_lines 테이블

```sql
-- supabase/migrations/00017_create_po_parse_lines.sql

CREATE TABLE po_parse_lines (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  purchase_order_id UUID NOT NULL REFERENCES purchase_orders(id) ON DELETE CASCADE,
  line_number INTEGER NOT NULL,
  -- raw 필드 (원본 텍스트)
  raw_description TEXT,
  raw_color TEXT,
  raw_quantity TEXT,
  raw_unit_price TEXT,
  raw_unit TEXT,
  raw_delivery_date TEXT,
  raw_destination TEXT,
  raw_item_code TEXT,
  -- parsed 필드 (변환된 값)
  parsed_description TEXT,
  parsed_color TEXT,
  parsed_quantity DECIMAL(12,2),
  parsed_unit_price DECIMAL(10,4),
  parsed_unit VARCHAR(5),
  parsed_delivery_date DATE,
  parsed_destination VARCHAR(200),
  parsed_item_code VARCHAR(50),
  -- 매칭 결과
  matched_product_id UUID REFERENCES products(id),
  matched_color_id UUID REFERENCES colors(id),
  product_match_confidence DECIMAL(3,2),
  color_match_confidence DECIMAL(3,2),
  is_new_product BOOLEAN NOT NULL DEFAULT false,
  -- 상태
  line_status VARCHAR(20) NOT NULL DEFAULT 'PARSED'
    CHECK (line_status IN ('PARSED', 'MODIFIED', 'APPROVED', 'REJECTED')),
  modified_by UUID REFERENCES auth.users(id),
  modified_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_po_parse_lines_po ON po_parse_lines (purchase_order_id);
CREATE INDEX idx_po_parse_lines_product ON po_parse_lines (matched_product_id);
CREATE INDEX idx_po_parse_lines_new ON po_parse_lines (is_new_product) WHERE is_new_product = true;

CREATE TRIGGER set_po_parse_lines_updated_at
  BEFORE UPDATE ON po_parse_lines
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
```

#### po_parse_history 테이블

```sql
-- supabase/migrations/00018_create_po_parse_history.sql

CREATE TABLE po_parse_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  purchase_order_id UUID NOT NULL REFERENCES purchase_orders(id) ON DELETE CASCADE,
  action VARCHAR(30) NOT NULL
    CHECK (action IN ('PARSED', 'REPARSED', 'MODIFIED', 'APPROVED', 'REJECTED')),
  parse_method VARCHAR(20) CHECK (parse_method IN ('TEMPLATE', 'LLM', 'OCR', 'MANUAL')),
  parse_duration_ms INTEGER,
  total_lines INTEGER,
  confidence_avg DECIMAL(3,2),
  changes JSONB,
  performed_by UUID NOT NULL REFERENCES auth.users(id),
  performed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_po_parse_history_po_time
  ON po_parse_history (purchase_order_id, performed_at);
```

#### file_attachments 테이블

```sql
-- supabase/migrations/00019_create_file_attachments.sql

CREATE TABLE file_attachments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entity_type VARCHAR(50) NOT NULL,
  entity_id UUID NOT NULL,
  storage_path TEXT NOT NULL,
  file_name VARCHAR(500) NOT NULL,
  file_size BIGINT NOT NULL,
  mime_type VARCHAR(100) NOT NULL,
  version INTEGER NOT NULL DEFAULT 1,
  parent_id UUID REFERENCES file_attachments(id),
  tags TEXT[] DEFAULT '{}',
  uploaded_by UUID NOT NULL REFERENCES auth.users(id),
  uploaded_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at TIMESTAMPTZ
);

CREATE INDEX idx_file_attachments_entity
  ON file_attachments (entity_type, entity_id);
CREATE UNIQUE INDEX uq_file_attachments_path
  ON file_attachments (storage_path);
```

### RLS 정책

```sql
-- supabase/migrations/00020_create_po_rls_policies.sql

-- purchase_orders RLS
ALTER TABLE purchase_orders ENABLE ROW LEVEL SECURITY;

-- admin: 전체 접근
CREATE POLICY "admin_all_po" ON purchase_orders
  FOR ALL TO authenticated
  USING (get_user_role() = 'admin')
  WITH CHECK (get_user_role() = 'admin');

-- mk_order: brand='MK' 데이터만
CREATE POLICY "mk_order_po" ON purchase_orders
  FOR ALL TO authenticated
  USING (get_user_role() = 'mk_order' AND brand = 'MK')
  WITH CHECK (get_user_role() = 'mk_order' AND brand = 'MK');

-- coach_order: brand='COACH' 데이터만
CREATE POLICY "coach_order_po" ON purchase_orders
  FOR ALL TO authenticated
  USING (get_user_role() = 'coach_order' AND brand = 'COACH')
  WITH CHECK (get_user_role() = 'coach_order' AND brand = 'COACH');

-- 기타 인증 사용자: 읽기만
CREATE POLICY "authenticated_read_po" ON purchase_orders
  FOR SELECT TO authenticated
  USING (is_active_user());

-- po_parse_templates RLS
ALTER TABLE po_parse_templates ENABLE ROW LEVEL SECURITY;

CREATE POLICY "authenticated_all_templates" ON po_parse_templates
  FOR ALL TO authenticated
  USING (is_active_user())
  WITH CHECK (is_active_user());

-- po_parse_lines RLS (purchase_orders와 동일한 브랜드 기반)
ALTER TABLE po_parse_lines ENABLE ROW LEVEL SECURITY;

CREATE POLICY "authenticated_all_parse_lines" ON po_parse_lines
  FOR ALL TO authenticated
  USING (is_active_user())
  WITH CHECK (is_active_user());

-- po_parse_history RLS
ALTER TABLE po_parse_history ENABLE ROW LEVEL SECURITY;

CREATE POLICY "authenticated_read_history" ON po_parse_history
  FOR SELECT TO authenticated
  USING (is_active_user());

CREATE POLICY "authenticated_insert_history" ON po_parse_history
  FOR INSERT TO authenticated
  WITH CHECK (is_active_user());

-- file_attachments RLS
ALTER TABLE file_attachments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "authenticated_read_files" ON file_attachments
  FOR SELECT TO authenticated
  USING (is_active_user() AND deleted_at IS NULL);

CREATE POLICY "authenticated_insert_files" ON file_attachments
  FOR INSERT TO authenticated
  WITH CHECK (is_active_user());

CREATE POLICY "admin_update_files" ON file_attachments
  FOR UPDATE TO authenticated
  USING (get_user_role() = 'admin' OR uploaded_by = auth.uid())
  WITH CHECK (get_user_role() = 'admin' OR uploaded_by = auth.uid());
```

### Supabase Storage 구조

```
solto-files/                    # Storage Bucket
├── po/
│   └── {year}/
│       └── {month}/
│           └── {po_number}_{supplier_short_name}_{timestamp}.{ext}
├── invoice/
├── test/
├── design/
└── label/
```

### 엔티티 관계도

```mermaid
erDiagram
    purchase_orders ||--o{ po_parse_lines : "has"
    purchase_orders ||--o{ po_parse_history : "has"
    purchase_orders }o--|| suppliers : "from"
    purchase_orders }o--|| seasons : "in"
    purchase_orders ||--o{ file_attachments : "attached"

    po_parse_lines }o--o| products : "matched"
    po_parse_lines }o--o| colors : "matched"
    po_parse_lines ||--o{ order_lines : "generates"

    po_parse_templates }o--|| suppliers : "for"

    file_attachments }o--o| file_attachments : "version_of"

    suppliers ||--o{ po_parse_templates : "has"
    products ||--o{ product_aliases : "has"
    colors ||--o{ color_aliases : "has"
```
