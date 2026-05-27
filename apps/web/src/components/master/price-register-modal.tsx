'use client';

/**
 * 단가 등록 모달 — INT-011 §4.8 합의 사항 적용
 *
 * 사용자 입력: 아이템 / 인코텀즈(옵션) / 국가(옵션) / 가격 / 통화(USD 디폴트) / 메모(옵션)
 *
 * 제거된 항목 (인터뷰 §4.8):
 *   - 유효기간 (valid_from/valid_to) — "의미가 없는 거고" (화자 1 35:57)
 *   - 거래선(SP) — "거래소는 필요 없는 걸로" (화자 4 36:40)
 *   - 수량 (min_qty) — "이 칸에서는 별로 필요 없을 것 같아요" (화자 5 38:42)
 *   - 가격표 ID/설명 — "그냥 시스템용" (화자 1 35:57) — 자동 매핑
 *   - price_source — 사용자 노출 X (자동 NEW)
 *
 * 시스템 자동 처리:
 *   - price_list_id = `PL-SELLING-{CURRENCY}` (없으면 생성)
 *   - price_source = 'NEW'
 *   - 변경 시 audit_log (history 추적)
 */
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { useMutation, useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import { useT } from '@/i18n/use-t';
import { Modal, Button } from '@solto/ui';
import {
    createPriceList,
    upsertPriceListItem,
    getItems,
    getPriceListItems,
} from '@/actions/master-data';

interface FormValues {
    item_id: string;
    price: number;
    currency: string;
    destination_country: string;
    incoterm: string;
    note: string;
}

export function PriceRegisterModal({
    open,
    onClose,
    onSaved,
}: {
    open: boolean;
    onClose: () => void;
    onSaved: () => void;
}) {
    const t = useT('master_prices');

    const {
        register,
        handleSubmit,
        reset,
        formState: { errors, isSubmitting },
    } = useForm<FormValues>({
        defaultValues: {
            currency: 'USD',
            destination_country: '',
            incoterm: '',
            note: '',
        },
    });

    // 아이템 목록
    const { data: itemsData } = useQuery({
        queryKey: ['items-for-price-modal'],
        enabled: open,
        queryFn: async () => {
            const r = await getItems({ pageSize: 500 });
            if (!r.success) throw new Error(r.error.message);
            return r.data;
        },
    });

    useEffect(() => {
        if (open) reset();
    }, [open, reset]);

    const submitMutation = useMutation({
        mutationFn: async (v: FormValues) => {
            // INT-011 §4.8 — 시스템 자동 가격표 매핑.
            // 통화별 SELLING 헤더 사용. 없으면 생성.
            const priceListId = `PL-SELLING-${v.currency}`;
            // 헤더 존재 확인 (간단히: items API 의 idempotent 등록 시도. 에러 시 무시)
            const existingListsRes = await getPriceListItems({
                price_list_type: 'SELLING',
                pageSize: 1,
            });
            const existingIds = new Set(
                ((existingListsRes.success ? existingListsRes.data.items : []) || []).map(
                    (r) => r.price_list_id,
                ),
            );
            if (!existingIds.has(priceListId)) {
                // 시도 — 이미 있으면 무시
                await createPriceList({
                    price_list_id: priceListId,
                    price_list_type: 'SELLING',
                    currency: v.currency,
                    valid_from: new Date().toISOString().slice(0, 10),
                    valid_to: null,
                    description: `Selling price list (${v.currency})`,
                }).catch(() => {/* 이미 있음 */});
            }

            const lineRes = await upsertPriceListItem({
                price_list_id: priceListId,
                item_id: v.item_id,
                bp_id: null, // INT-011 §4.8 — 거래선 분기 X
                destination_country: v.destination_country || null,
                incoterm: v.incoterm || null,
                price: Number(v.price),
                min_qty: null, // INT-011 §4.8 — 수량 임계 X (surcharge 흡수)
                price_source: 'NEW',
            });
            if (!lineRes.success) throw new Error(lineRes.error.message);
        },
        onSuccess: () => {
            toast.success(t('register_ok', '단가 등록 완료'));
            onSaved();
        },
        onError: (e: Error) => toast.error(e.message),
    });

    return (
        <Modal open={open} onClose={onClose} title={t('register_title', '단가 등록')} size="md">
            <form
                onSubmit={handleSubmit((v) => submitMutation.mutate(v))}
                className="p-5 space-y-4"
            >
                {/* INT-011 §4 — 한 줄로 핵심만 */}
                <div className="space-y-3">
                    {/* 아이템 (필수) */}
                    <div>
                        <label className="text-sm font-medium">
                            {t('field_item', '아이템')} <span className="text-danger">*</span>
                        </label>
                        <select
                            {...register('item_id', { required: true })}
                            className="erp-select w-full mt-1"
                        >
                            <option value="">— {t('select', '선택')} —</option>
                            {(itemsData?.items ?? []).map(
                                (i: { item_id: string; common_name?: string | null }) => (
                                    <option key={i.item_id} value={i.item_id}>
                                        {i.common_name ?? i.item_id} ({i.item_id})
                                    </option>
                                ),
                            )}
                        </select>
                        {errors.item_id && (
                            <p className="text-xs text-danger mt-0.5">{t('required', '필수')}</p>
                        )}
                    </div>

                    {/* 가격 + 통화 */}
                    <div className="grid grid-cols-3 gap-2">
                        <div className="col-span-2">
                            <label className="text-sm font-medium">
                                {t('field_price', '가격')} <span className="text-danger">*</span>
                            </label>
                            <input
                                type="number"
                                step="0.01"
                                {...register('price', {
                                    required: true,
                                    valueAsNumber: true,
                                    min: 0,
                                })}
                                className="erp-select w-full mt-1 font-mono text-lg"
                                placeholder="0.00"
                            />
                            {errors.price && (
                                <p className="text-xs text-danger mt-0.5">
                                    {t('price_required', '가격 필수')}
                                </p>
                            )}
                        </div>
                        <div>
                            <label className="text-sm font-medium">
                                {t('field_currency', '통화')}
                            </label>
                            <select
                                {...register('currency', { required: true })}
                                className="erp-select w-full mt-1"
                            >
                                <option value="USD">USD</option>
                                <option value="KRW">KRW</option>
                                <option value="VND">VND</option>
                            </select>
                        </div>
                    </div>

                    {/* 인코텀즈 + 국가 (옵션) */}
                    <div className="grid grid-cols-2 gap-2">
                        <div>
                            <label className="text-sm">
                                {t('field_incoterm', '인코텀즈')}{' '}
                                <span className="text-muted-foreground">({t('optional', '옵션')})</span>
                            </label>
                            <select {...register('incoterm')} className="erp-select w-full mt-1">
                                <option value="">—</option>
                                <option value="FOB">FOB</option>
                                <option value="CFR">CFR</option>
                                <option value="CIF">CIF</option>
                                <option value="CNF_SEA">CNF_SEA</option>
                                <option value="CNF_AIR">CNF_AIR</option>
                                <option value="EXW">EXW</option>
                                <option value="DAP">DAP</option>
                                <option value="DDP">DDP</option>
                            </select>
                        </div>
                        <div>
                            <label className="text-sm">
                                {t('field_destination', '국가')}{' '}
                                <span className="text-muted-foreground">({t('optional', '옵션')})</span>
                            </label>
                            <input
                                {...register('destination_country')}
                                placeholder="VN / KH / CN ..."
                                className="erp-select w-full mt-1 uppercase"
                                maxLength={5}
                            />
                        </div>
                    </div>

                    {/* 메모 (옵션) — 변경 사유 */}
                    <div>
                        <label className="text-sm">
                            {t('field_note', '메모 (변경 사유)')}{' '}
                            <span className="text-muted-foreground">({t('optional', '옵션')})</span>
                        </label>
                        <input
                            {...register('note')}
                            placeholder={t('note_placeholder', '예: 시즌 갱신 / 협상 인상')}
                            className="erp-select w-full mt-1"
                        />
                    </div>
                </div>

                {/* 안내 */}
                <p className="text-[10px] text-muted-foreground">
                    {t(
                        'note_hint',
                        '* PO 별 변동(ML/MOQ/CIF/운임/환율 등)은 PO 입력 단계의 surcharge 로. 거래선/수량 임계는 입력 안 합니다.',
                    )}
                </p>

                <div className="flex justify-end gap-2 pt-2 border-t">
                    <Button variant="secondary" type="button" onClick={onClose}>
                        {t('cancel', '취소')}
                    </Button>
                    <Button type="submit" disabled={isSubmitting}>
                        {isSubmitting ? t('saving', '저장 중...') : t('save', '저장')}
                    </Button>
                </div>
            </form>
        </Modal>
    );
}
