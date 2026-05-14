'use client';

/**
 * 단가 등록 모달 — 신규 단가 등록 또는 새 가격 헤더 + 첫 라인 동시 등록
 *
 * Steps:
 *   1. price_list (헤더) 선택 또는 신규 생성 (type/currency/valid_from/valid_to)
 *   2. price_list_item (라인) 정보 입력 (item, bp, incoterm, dest, qty, price, source)
 *   3. 저장 — 헤더 신규 시 createPriceList 후 upsertPriceListItem
 */

import { useEffect } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { useMutation, useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import { useT } from '@/i18n/use-t';
import { Modal, Button, DateInput } from '@solto/ui';
import {
    createPriceList,
    upsertPriceListItem,
    getItems,
    getSuppliersForSelect,
} from '@/actions/master-data';

interface FormValues {
    // 헤더 모드
    header_mode: 'new' | 'existing';
    // 헤더 (신규)
    price_list_id: string;
    price_list_type: string;
    currency: string;
    valid_from: string;
    valid_to: string;
    description: string;
    // 헤더 (기존 선택)
    existing_price_list_id: string;
    // 라인
    item_id: string;
    bp_id: string;
    destination_country: string;
    incoterm: string;
    price: number;
    min_qty: number;
    price_source: 'NEW' | 'ML' | 'CARRY_OVER' | 'SURCHARGE';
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
    const today = new Date().toISOString().slice(0, 10);
    const oneYearLater = new Date(Date.now() + 365 * 86400_000).toISOString().slice(0, 10);

    const {
        register,
        control,
        handleSubmit,
        reset,
        watch,
        formState: { errors, isSubmitting },
    } = useForm<FormValues>({
        defaultValues: {
            header_mode: 'new',
            price_list_type: 'SELLING',
            currency: 'USD',
            valid_from: today,
            valid_to: oneYearLater,
            price_source: 'NEW',
            destination_country: '',
            incoterm: '',
            min_qty: 0,
        },
    });

    const headerMode = watch('header_mode');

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
    // SP 목록
    const { data: spData } = useQuery({
        queryKey: ['suppliers-for-price-modal'],
        enabled: open,
        queryFn: async () => {
            const r = await getSuppliersForSelect({ limit: 500 });
            if (!r.success) throw new Error(r.error.message);
            return r.data;
        },
    });

    useEffect(() => {
        if (open) reset();
    }, [open, reset]);

    const submitMutation = useMutation({
        mutationFn: async (v: FormValues) => {
            let priceListId: string;
            if (v.header_mode === 'new') {
                // 헤더 신규
                const id = v.price_list_id || `${v.price_list_type}-${today.replace(/-/g, '')}`;
                const headerRes = await createPriceList({
                    price_list_id: id,
                    price_list_type: v.price_list_type,
                    currency: v.currency,
                    valid_from: v.valid_from,
                    valid_to: v.valid_to || null,
                    description: v.description,
                });
                if (!headerRes.success) throw new Error(headerRes.error.message);
                priceListId = id;
            } else {
                priceListId = v.existing_price_list_id;
                if (!priceListId) throw new Error('Existing price list ID required');
            }

            const lineRes = await upsertPriceListItem({
                price_list_id: priceListId,
                item_id: v.item_id,
                bp_id: v.bp_id || null,
                destination_country: v.destination_country || null,
                incoterm: v.incoterm || null,
                price: Number(v.price),
                min_qty: v.min_qty ? Number(v.min_qty) : null,
                price_source: v.price_source,
            });
            if (!lineRes.success) throw new Error(lineRes.error.message);
        },
        onSuccess: () => {
            toast.success(t('register_ok', 'Price registered'));
            onSaved();
        },
        onError: (e: Error) => toast.error(e.message),
    });

    return (
        <Modal open={open} onClose={onClose} title={t('register_title', 'Register New Price')} size="lg">
                <form
                    onSubmit={handleSubmit((v) => submitMutation.mutate(v))}
                    className="p-6 space-y-5"
                >
                    {/* 헤더 모드 */}
                    <div className="space-y-2">
                        <label className="text-sm font-medium">
                            {t('header_mode', 'Price list header')}
                        </label>
                        <div className="flex gap-4 text-sm">
                            <label>
                                <input
                                    type="radio"
                                    value="new"
                                    {...register('header_mode')}
                                    className="mr-1"
                                />
                                {t('header_new', 'Create new header')}
                            </label>
                            <label>
                                <input
                                    type="radio"
                                    value="existing"
                                    {...register('header_mode')}
                                    className="mr-1"
                                />
                                {t('header_existing', 'Use existing header')}
                            </label>
                        </div>
                    </div>

                    {headerMode === 'new' ? (
                        <>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="text-sm">{t('field_type', 'Type')} *</label>
                                    <select
                                        {...register('price_list_type', { required: true })}
                                        className="erp-select w-full"
                                    >
                                        <option value="SELLING">SELLING</option>
                                        <option value="BUYING">BUYING</option>
                                        <option value="FACTORY">FACTORY</option>
                                        <option value="FOB">FOB</option>
                                        <option value="CNF_SEA">CNF_SEA</option>
                                        <option value="CNF_AIR">CNF_AIR</option>
                                        <option value="EXW">EXW</option>
                                        <option value="FDS">FDS</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="text-sm">
                                        {t('field_currency', 'Currency')} *
                                    </label>
                                    <select
                                        {...register('currency', { required: true })}
                                        className="erp-select w-full"
                                    >
                                        <option value="USD">USD</option>
                                        <option value="KRW">KRW</option>
                                        <option value="VND">VND</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="text-sm">
                                        {t('field_valid_from', 'Valid from')} *
                                    </label>
                                    <Controller
                                        control={control}
                                        name="valid_from"
                                        rules={{ required: true }}
                                        render={({ field }) => (
                                            <DateInput
                                                value={field.value ?? ''}
                                                onChange={(v) => field.onChange(v)}
                                                className="w-full"
                                            />
                                        )}
                                    />
                                </div>
                                <div>
                                    <label className="text-sm">
                                        {t('field_valid_to', 'Valid to')}
                                    </label>
                                    <Controller
                                        control={control}
                                        name="valid_to"
                                        render={({ field }) => (
                                            <DateInput
                                                value={field.value ?? ''}
                                                onChange={(v) => field.onChange(v)}
                                                className="w-full"
                                            />
                                        )}
                                    />
                                </div>
                            </div>
                            <div>
                                <label className="text-sm">
                                    {t('field_pl_id', 'Price list ID (optional, auto if blank)')}
                                </label>
                                <input
                                    {...register('price_list_id')}
                                    placeholder="e.g. SELL-MK-2026"
                                    className="erp-select w-full font-mono"
                                />
                            </div>
                            <div>
                                <label className="text-sm">
                                    {t('field_description', 'Description')}
                                </label>
                                <input
                                    {...register('description')}
                                    className="erp-select w-full"
                                    placeholder={t(
                                        'description_ph',
                                        'e.g. MK 2026 SS Selling Prices',
                                    )}
                                />
                            </div>
                        </>
                    ) : (
                        <div>
                            <label className="text-sm">
                                {t('field_existing_pl', 'Existing price list ID')} *
                            </label>
                            <input
                                {...register('existing_price_list_id', { required: true })}
                                placeholder="e.g. SELL-2026"
                                className="erp-select w-full font-mono"
                            />
                            <p className="text-xs text-muted-foreground mt-1">
                                {t(
                                    'hint_existing',
                                    "Tip: copy from an existing row's price_list_id.",
                                )}
                            </p>
                        </div>
                    )}

                    <hr />

                    {/* 라인 */}
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="text-sm">{t('field_item', 'Item')} *</label>
                            <select
                                {...register('item_id', { required: true })}
                                className="erp-select w-full"
                            >
                                <option value="">— {t('select', 'select')} —</option>
                                {(itemsData?.items ?? []).map(
                                    (i: { item_id: string; common_name?: string | null }) => (
                                        <option key={i.item_id} value={i.item_id}>
                                            {i.common_name ?? i.item_id} ({i.item_id})
                                        </option>
                                    ),
                                )}
                            </select>
                            {errors.item_id && <p className="text-xs text-danger">Required</p>}
                        </div>
                        <div>
                            <label className="text-sm">
                                {t('field_sp', 'SP (blank = default)')}
                            </label>
                            <select {...register('bp_id')} className="erp-select w-full">
                                <option value="">— {t('default_all', 'all')} —</option>
                                {(spData ?? []).map(
                                    (sp: {
                                        bp_id: string;
                                        kr_display_name?: string | null;
                                        legal_name?: string | null;
                                    }) => (
                                        <option key={sp.bp_id} value={sp.bp_id}>
                                            {sp.kr_display_name ?? sp.legal_name ?? sp.bp_id}
                                        </option>
                                    ),
                                )}
                            </select>
                        </div>
                        <div>
                            <label className="text-sm">{t('field_source', 'Source')} *</label>
                            <select
                                {...register('price_source', { required: true })}
                                className="erp-select w-full"
                            >
                                <option value="NEW">NEW</option>
                                <option value="ML">ML</option>
                                <option value="CARRY_OVER">CARRY_OVER</option>
                                <option value="SURCHARGE">SURCHARGE</option>
                            </select>
                        </div>
                        <div>
                            <label className="text-sm">{t('field_incoterm', 'Incoterm')}</label>
                            <select {...register('incoterm')} className="erp-select w-full">
                                <option value="">—</option>
                                <option value="FOB">FOB</option>
                                <option value="CNF_SEA">CNF_SEA</option>
                                <option value="CNF_AIR">CNF_AIR</option>
                                <option value="EXW">EXW</option>
                                <option value="DDP">DDP</option>
                            </select>
                        </div>
                        <div>
                            <label className="text-sm">
                                {t('field_destination', 'Destination country')}
                            </label>
                            <input
                                {...register('destination_country')}
                                placeholder="e.g. US, VN"
                                className="erp-select w-full uppercase"
                                maxLength={5}
                            />
                        </div>
                        <div>
                            <label className="text-sm">{t('field_min_qty', 'Min qty (m)')}</label>
                            <input
                                type="number"
                                {...register('min_qty')}
                                className="erp-select w-full font-mono"
                                placeholder="0"
                            />
                        </div>
                        <div className="col-span-2">
                            <label className="text-sm">{t('field_price', 'Price')} *</label>
                            <input
                                type="number"
                                step="0.01"
                                {...register('price', {
                                    required: true,
                                    valueAsNumber: true,
                                    min: 0,
                                })}
                                className="erp-select w-full font-mono text-lg"
                                placeholder="0.00"
                            />
                            {errors.price && (
                                <p className="text-xs text-danger">
                                    {t('price_required', 'Price required')}
                                </p>
                            )}
                        </div>
                    </div>

                    <div className="flex justify-end gap-2 pt-2">
                        <Button variant="secondary" type="button" onClick={onClose}>
                            {t('cancel', 'Cancel')}
                        </Button>
                        <Button type="submit" disabled={isSubmitting}>
                            {isSubmitting ? t('saving', 'Saving...') : t('save', 'Save')}
                        </Button>
                    </div>
                </form>
        </Modal>
    );
}
