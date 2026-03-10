-- SPEC-13: factory_allocations 테이블
CREATE TABLE IF NOT EXISTS public.factory_allocations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_line_id UUID NOT NULL REFERENCES public.order_lines(id),
    factory_id UUID NOT NULL REFERENCES public.factories(id),
    allocation_method VARCHAR(10) CHECK (allocation_method IN ('AUTO', 'MANUAL')),
    allocation_rule VARCHAR(100),
    status VARCHAR(15) DEFAULT 'PROPOSED' CHECK (status IN ('PROPOSED', 'CONFIRMED', 'REJECTED')),
    confirmed_by UUID REFERENCES auth.users(id),
    confirmed_at TIMESTAMPTZ,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT now(),
    created_by UUID REFERENCES auth.users(id)
);

CREATE INDEX idx_alloc_order ON public.factory_allocations(order_line_id);
CREATE INDEX idx_alloc_factory ON public.factory_allocations(factory_id);
CREATE INDEX idx_alloc_status ON public.factory_allocations(status);

-- calendar_events 테이블
CREATE TABLE IF NOT EXISTS public.calendar_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title VARCHAR(300) NOT NULL,
    event_type VARCHAR(30) NOT NULL CHECK (event_type IN ('PO_DELIVERY', 'FACTORY_DELIVERY', 'PI_SEND', 'SHIPMENT', 'AP_DUE', 'SEASON_CLOSE', 'CUSTOM')),
    start_date DATE NOT NULL,
    end_date DATE,
    all_day BOOLEAN DEFAULT true,
    entity_type VARCHAR(50),
    entity_id UUID,
    brand VARCHAR(10),
    team VARCHAR(30),
    color VARCHAR(20),
    google_event_id VARCHAR(200),
    created_by UUID REFERENCES auth.users(id),
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_cal_date ON public.calendar_events(start_date);
CREATE INDEX idx_cal_type ON public.calendar_events(event_type);
CREATE INDEX idx_cal_brand ON public.calendar_events(brand);

-- RLS
ALTER TABLE public.factory_allocations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.calendar_events ENABLE ROW LEVEL SECURITY;

CREATE POLICY alloc_select ON public.factory_allocations FOR SELECT USING (auth.uid() IS NOT NULL);
CREATE POLICY alloc_insert ON public.factory_allocations FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);
CREATE POLICY alloc_update ON public.factory_allocations FOR UPDATE USING (auth.uid() IS NOT NULL);

CREATE POLICY cal_select ON public.calendar_events FOR SELECT USING (auth.uid() IS NOT NULL);
CREATE POLICY cal_insert ON public.calendar_events FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);
CREATE POLICY cal_update ON public.calendar_events FOR UPDATE USING (auth.uid() IS NOT NULL);
