-- SPEC-14: design_images 테이블
CREATE TABLE IF NOT EXISTS public.design_images (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    file_path VARCHAR(500) NOT NULL,
    thumbnail_path VARCHAR(500),
    embedding TEXT, -- pgvector 확장 활성화 후 vector(1536)으로 변경
    season_id UUID REFERENCES public.seasons(id),
    product_id UUID REFERENCES public.products(id),
    design_code VARCHAR(100),
    brand VARCHAR(10) CHECK (brand IN ('MK', 'COACH', 'KS')),
    pattern_type VARCHAR(50),
    metadata JSONB,
    has_repeat_file BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),
    created_by UUID REFERENCES auth.users(id),
    deleted_at TIMESTAMPTZ
);

CREATE INDEX idx_design_season ON public.design_images(season_id);
CREATE INDEX idx_design_product ON public.design_images(product_id);
CREATE INDEX idx_design_brand ON public.design_images(brand);
CREATE INDEX idx_design_code ON public.design_images(design_code);

-- test_results 테이블
CREATE TABLE IF NOT EXISTS public.test_results (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    product_id UUID NOT NULL REFERENCES public.products(id),
    color_id UUID REFERENCES public.colors(id),
    season_id UUID REFERENCES public.seasons(id),
    test_type VARCHAR(10) NOT NULL CHECK (test_type IN ('PHYSICAL', 'CHEMICAL')),
    test_institution VARCHAR(10) NOT NULL CHECK (test_institution IN ('SGS', 'FACTORY')),
    factory_id UUID REFERENCES public.factories(id),
    pdf_path VARCHAR(500) NOT NULL,
    ocr_data JSONB,
    overall_result VARCHAR(5) CHECK (overall_result IN ('PASS', 'FAIL')),
    test_date DATE,
    notes TEXT,
    dev_chart_updated BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),
    created_by UUID REFERENCES auth.users(id),
    deleted_at TIMESTAMPTZ
);

CREATE INDEX idx_test_product ON public.test_results(product_id);
CREATE INDEX idx_test_type ON public.test_results(test_type);
CREATE INDEX idx_test_result ON public.test_results(overall_result);
CREATE INDEX idx_test_date ON public.test_results(test_date);

-- test_result_items 테이블
CREATE TABLE IF NOT EXISTS public.test_result_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    test_result_id UUID NOT NULL REFERENCES public.test_results(id) ON DELETE CASCADE,
    item_name VARCHAR(200) NOT NULL,
    measured_value VARCHAR(100),
    standard_value VARCHAR(100),
    unit VARCHAR(30),
    result VARCHAR(5) CHECK (result IN ('PASS', 'FAIL')),
    sort_order INTEGER,
    created_at TIMESTAMPTZ DEFAULT now(),
    UNIQUE(test_result_id, item_name)
);

CREATE INDEX idx_test_item_result ON public.test_result_items(test_result_id);

-- repeat_patterns 테이블
CREATE TABLE IF NOT EXISTS public.repeat_patterns (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    design_image_id UUID NOT NULL REFERENCES public.design_images(id),
    original_file_path VARCHAR(500) NOT NULL,
    repeat_file_path VARCHAR(500),
    preview_image_path VARCHAR(500),
    status VARCHAR(15) DEFAULT 'ANALYZING' CHECK (status IN ('ANALYZING', 'GENERATING', 'PREVIEW', 'CONFIRMED', 'REJECTED')),
    version INTEGER DEFAULT 1,
    generation_type VARCHAR(10) DEFAULT 'AUTO' CHECK (generation_type IN ('AUTO', 'OUTSOURCE')),
    analysis_result JSONB,
    confirmed_by UUID REFERENCES auth.users(id),
    confirmed_at TIMESTAMPTZ,
    rejection_reason TEXT,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),
    created_by UUID REFERENCES auth.users(id),
    deleted_at TIMESTAMPTZ
);

CREATE INDEX idx_repeat_design ON public.repeat_patterns(design_image_id);
CREATE INDEX idx_repeat_status ON public.repeat_patterns(status);
