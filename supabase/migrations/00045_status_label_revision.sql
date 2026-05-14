-- ============================================================
-- 00045 — 상태 라벨 재정의 (사용자 합의 — 옵션 A)
-- ============================================================
-- 00043 에서 DRAFT 를 '초안/Draft' 로 통일했으나
-- "문서 작성" 뉘앙스가 ERP O2C 워크플로에 부적합.
-- DRAFT = PO 접수/Received, CLOSED = 정산 완료/Settled 로 교체.
-- ============================================================

UPDATE i18n_terms SET ko = 'PO 접수',   en = 'Received' WHERE term_key = 'weekly.status_draft';
UPDATE i18n_terms SET ko = 'PO 접수',   en = 'Received' WHERE term_key = 'common_status.draft';
UPDATE i18n_terms SET ko = '정산 완료', en = 'Settled'  WHERE term_key = 'weekly.status_closed';
UPDATE i18n_terms SET ko = '정산 완료', en = 'Settled'  WHERE term_key = 'common_status.closed';
