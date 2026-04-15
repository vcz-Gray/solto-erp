-- SPEC-09: 물품대 RLS 정책
ALTER TABLE public.accounts_payable ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.monthly_closings ENABLE ROW LEVEL SECURITY;

-- accounts_payable: accounting/admin CRUD, executive 읽기
CREATE POLICY ap_select ON public.accounts_payable FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM public.user_profiles
            WHERE user_profiles.id = auth.uid()
            AND user_profiles.role IN ('admin', 'accounting', 'executive')
        )
    );

CREATE POLICY ap_insert ON public.accounts_payable FOR INSERT
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.user_profiles
            WHERE user_profiles.id = auth.uid()
            AND user_profiles.role IN ('admin', 'accounting')
        )
    );

CREATE POLICY ap_update ON public.accounts_payable FOR UPDATE
    USING (
        EXISTS (
            SELECT 1 FROM public.user_profiles
            WHERE user_profiles.id = auth.uid()
            AND user_profiles.role IN ('admin', 'accounting')
        )
    );

CREATE POLICY ap_delete ON public.accounts_payable FOR DELETE
    USING (
        EXISTS (
            SELECT 1 FROM public.user_profiles
            WHERE user_profiles.id = auth.uid()
            AND user_profiles.role IN ('admin', 'accounting')
        )
    );

-- payment_records: accounting/admin CRUD, executive 읽기
CREATE POLICY payment_select ON public.payment_records FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM public.user_profiles
            WHERE user_profiles.id = auth.uid()
            AND user_profiles.role IN ('admin', 'accounting', 'executive')
        )
    );

CREATE POLICY payment_insert ON public.payment_records FOR INSERT
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.user_profiles
            WHERE user_profiles.id = auth.uid()
            AND user_profiles.role IN ('admin', 'accounting')
        )
    );

-- monthly_closings: accounting/admin CRUD, executive 읽기
CREATE POLICY closing_select ON public.monthly_closings FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM public.user_profiles
            WHERE user_profiles.id = auth.uid()
            AND user_profiles.role IN ('admin', 'accounting', 'executive')
        )
    );

CREATE POLICY closing_insert ON public.monthly_closings FOR INSERT
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.user_profiles
            WHERE user_profiles.id = auth.uid()
            AND user_profiles.role IN ('admin', 'accounting')
        )
    );

CREATE POLICY closing_update ON public.monthly_closings FOR UPDATE
    USING (
        EXISTS (
            SELECT 1 FROM public.user_profiles
            WHERE user_profiles.id = auth.uid()
            AND user_profiles.role IN ('admin', 'accounting')
        )
    );
