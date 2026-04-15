-- 보완 테이블: 공장 출고 대기, 공정 이력, 전사지 입출고 이력, 테스트 결과

-- J-16: 공장 출고 데이터 수신 대기 테이블
CREATE TABLE IF NOT EXISTS pending_factory_shipments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  factory_id UUID REFERENCES factories(id),
  order_line_id UUID REFERENCES order_lines(id),
  po_number TEXT,
  product_name TEXT,
  color_name TEXT,
  quantity NUMERIC(12,2) NOT NULL DEFAULT 0,
  roll_count INTEGER NOT NULL DEFAULT 0,
  weight_kg NUMERIC(10,2) DEFAULT 0,
  shipment_date DATE,
  status TEXT NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING','CONFIRMED','REJECTED','CANCELLED')),
  confirmed_at TIMESTAMPTZ,
  confirmed_by UUID REFERENCES user_profiles(id),
  created_by UUID REFERENCES user_profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- AB: 공정 단계 이동 이력
CREATE TABLE IF NOT EXISTS production_stage_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  production_tracking_id UUID NOT NULL REFERENCES production_tracking(id) ON DELETE CASCADE,
  from_stage_id UUID REFERENCES process_stage_masters(id),
  to_stage_id UUID REFERENCES process_stage_masters(id),
  changed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  changed_by UUID REFERENCES user_profiles(id),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- M: 전사지 재고 입출고 이력
CREATE TABLE IF NOT EXISTS transfer_stock_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  transfer_paper_id UUID NOT NULL REFERENCES transfer_papers(id),
  transaction_type TEXT NOT NULL CHECK (transaction_type IN ('IN','OUT','ADJUST')),
  stock_type TEXT NOT NULL CHECK (stock_type IN ('FG','FILM')),
  quantity NUMERIC(12,2) NOT NULL,
  order_id UUID,
  notes TEXT,
  transacted_by UUID REFERENCES user_profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 전사지 출고 라인 테이블
CREATE TABLE IF NOT EXISTS transfer_shipment_lines (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  transfer_shipment_id UUID NOT NULL REFERENCES transfer_shipments(id) ON DELETE CASCADE,
  transfer_paper_id UUID NOT NULL REFERENCES transfer_papers(id),
  quantity NUMERIC(12,2) NOT NULL,
  stock_type TEXT NOT NULL DEFAULT 'FG' CHECK (stock_type IN ('FG','FILM')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- V: 테스트 결과 테이블
CREATE TABLE IF NOT EXISTS test_results (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID REFERENCES products(id),
  color_id UUID REFERENCES colors(id),
  season_id UUID REFERENCES seasons(id),
  test_type TEXT NOT NULL,
  test_institution TEXT NOT NULL,
  test_date DATE NOT NULL,
  report_number TEXT,
  overall_result TEXT NOT NULL CHECK (overall_result IN ('PASS','FAIL','CONDITIONAL')),
  notes TEXT,
  created_by UUID REFERENCES user_profiles(id),
  deleted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- V: 테스트 결과 항목
CREATE TABLE IF NOT EXISTS test_result_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  test_result_id UUID NOT NULL REFERENCES test_results(id) ON DELETE CASCADE,
  test_item_name TEXT NOT NULL,
  standard_value TEXT,
  actual_value TEXT,
  unit TEXT,
  result TEXT NOT NULL CHECK (result IN ('PASS','FAIL')),
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- AA: 리핏 패턴 테이블
CREATE TABLE IF NOT EXISTS repeat_patterns (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  design_image_id UUID REFERENCES design_images(id),
  repeat_type TEXT NOT NULL,
  width_cm NUMERIC(8,2),
  height_cm NUMERIC(8,2),
  offset_x NUMERIC(8,2) DEFAULT 0,
  offset_y NUMERIC(8,2) DEFAULT 0,
  generation_type TEXT DEFAULT 'MANUAL' CHECK (generation_type IN ('MANUAL','AI')),
  status TEXT DEFAULT 'DRAFT' CHECK (status IN ('DRAFT','REVIEW','APPROVED','REJECTED')),
  file_path TEXT,
  notes TEXT,
  created_by UUID REFERENCES user_profiles(id),
  deleted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- I: 공장 배분 테이블
CREATE TABLE IF NOT EXISTS factory_allocations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_line_id UUID NOT NULL REFERENCES order_lines(id),
  factory_id UUID NOT NULL REFERENCES factories(id),
  allocated_quantity NUMERIC(12,2) NOT NULL,
  status TEXT DEFAULT 'ALLOCATED' CHECK (status IN ('ALLOCATED','IN_PRODUCTION','COMPLETED','CANCELLED')),
  notes TEXT,
  created_by UUID REFERENCES user_profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 인덱스
CREATE INDEX IF NOT EXISTS idx_pending_factory_shipments_status ON pending_factory_shipments(status);
CREATE INDEX IF NOT EXISTS idx_pending_factory_shipments_factory ON pending_factory_shipments(factory_id);
CREATE INDEX IF NOT EXISTS idx_production_stage_history_tracking ON production_stage_history(production_tracking_id);
CREATE INDEX IF NOT EXISTS idx_transfer_stock_transactions_paper ON transfer_stock_transactions(transfer_paper_id);
CREATE INDEX IF NOT EXISTS idx_test_results_product ON test_results(product_id);
CREATE INDEX IF NOT EXISTS idx_test_results_date ON test_results(test_date);
CREATE INDEX IF NOT EXISTS idx_repeat_patterns_design ON repeat_patterns(design_image_id);
CREATE INDEX IF NOT EXISTS idx_factory_allocations_order ON factory_allocations(order_line_id);
CREATE INDEX IF NOT EXISTS idx_factory_allocations_factory ON factory_allocations(factory_id);
