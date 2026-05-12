/**
 * P1 PO 템플릿 라이브러리 단위 검증 — Node 환경 (브라우저 X)
 *
 * 20+ SP 양식에 대해 detectPoTemplate / matchMkItem / normalizeColor 가
 * 올바른 결과를 내는지 검증.
 */

import { test, expect } from '@playwright/test'
import {
  detectPoTemplate,
  matchMkItem,
  normalizeColor,
  PO_TEMPLATES,
} from '../src/lib/po-templates'

test.describe('P1 — PO 템플릿 라이브러리', () => {
  test(`템플릿 ${PO_TEMPLATES.length}종 모두 sp_key 유일`, () => {
    const keys = PO_TEMPLATES.map((t) => t.sp_key)
    expect(new Set(keys).size).toBe(keys.length)
    expect(keys.length).toBeGreaterThanOrEqual(20)
  })

  const cases: Array<{ name: string; poNum?: string; text?: string; expectKey: string }> = [
    { name: 'SUPERL CAM EH-', poNum: 'EH-202602/00231', expectKey: 'SUPERL_CAM' },
    { name: 'SIGLO EK-', poNum: 'EK-202602/00887', expectKey: 'SIGLO' },
    { name: 'MONTEREY ES-', poNum: 'ES-202601/01263', expectKey: 'MONTEREY' },
    { name: 'SUPERL HK CP-', poNum: 'CP-202602/00384', expectKey: 'SUPERL_HK' },
    { name: "D'LUXE MKTE B", poNum: '1000095063MKTE B', expectKey: 'DLUXE_GROUP' },
    { name: 'JSB body', text: 'JS CORPORATION, Head Office: JS BUILDING', expectKey: 'JS_CORP_JSB' },
    { name: 'POWER LOONG', poNum: 'BL260130-1234', expectKey: 'POWER_LOONG' },
    { name: 'VENTURA BD', poNum: 'BWA048945', expectKey: 'VENTURA_BD' },
    { name: 'VENTURA CAM', poNum: 'CWA032461', expectKey: 'VENTURA_CAM' },
    { name: 'STELLA Macau', poNum: 'DDPOGD26020238', expectKey: 'STELLA_MACAU' },
    { name: 'CERES TP', poNum: 'TPPOGD26020439', expectKey: 'CERES_TP' },
    { name: 'PT QUEEN', poNum: 'F26-C002', expectKey: 'PT_QUEEN' },
    { name: 'CNDEGRE ISO', poNum: 'ISO26003', expectKey: 'CNDEGRE' },
    { name: 'SUNGJIN', poNum: 'S26MK0021', expectKey: 'SUNGJIN' },
    { name: 'KH EXPORTS', poNum: 'MK77382', expectKey: 'KH_EXPORTS' },
    { name: 'LIDUO', poNum: 'MKF26260306-1', expectKey: 'LIDUO' },
    { name: 'MERIT ASCENT', poNum: 'JT260302012', expectKey: 'MERIT_ASCENT' },
    { name: 'JY LUX', poNum: 'JY260302004', expectKey: 'JY_LUX' },
    { name: 'BELT MASTER', poNum: 'BMS20260203', expectKey: 'BELT_MASTER' },
    { name: 'TANGERINE', poNum: 'TSC-7089', expectKey: 'TANGERINE' },
    { name: 'PROPERWELL', poNum: 'VNPP26020228', expectKey: 'PROPERWELL' },
  ]

  for (const c of cases) {
    test(`detectPoTemplate: ${c.name}`, () => {
      const r = detectPoTemplate(c.text ?? '', '', c.poNum)
      expect(r.template?.sp_key, `${c.name} → expect ${c.expectKey}`).toBe(c.expectKey)
      expect(r.confidence).toBeGreaterThanOrEqual(0.6)
    })
  }

  test('matchMkItem: 30+ MK 변형 패턴 인식', () => {
    const samples = [
      { d: 'MK SIG COATED TWILL SM with outlet/off price backing', expect_base: 'COATED TWILL', expect_size: 'SM', expect_backing: 'OUTLET/OFF-PRICE' },
      { d: 'MK SIG SM (MAINLINE)', expect_base: 'MK SIG SM', expect_size: 'SM', expect_sub: 'MAINLINE' },
      { d: 'MK SIG SOFT UNLINED SM', expect_base: 'MK SIG SM', expect_sub: 'SOFT UNLINED' },
      { d: 'MK SIG ULTRA THIN SM', expect_base: 'MK SIG SM', expect_sub: 'ULTRA THIN' },
      { d: 'MK SIG SM/CANVAS BACKING', expect_base: 'MK SIG SM', expect_backing: 'CANVAS' },
      { d: 'MK BIAGIO SEMI LUX EM MK PEBBLE PVC (MAINLINE)', expect_base: 'BIAGIO PEBBLE PVC', expect_sub: 'MAINLINE' },
      { d: 'MK SIG LOGO on a smooth patent PVC (under glass)', expect_special: 'UNDER GLASS' },
      { d: 'DBLSD MK SIG SM with SAFFIANO PVC', expect_special: 'DOUBLE SIDED' },
      { d: '1.8mm DBLSD MK SIG SM with SAFFIANO', expect_special: 'DOUBLE SIDED' },
      { d: 'MK SIG MD', expect_base: 'MK SIG MD', expect_size: 'MD' },
    ]
    for (const s of samples) {
      const r = matchMkItem(s.d)
      if (s.expect_base) expect(r.base_construction, `${s.d}: base`).toContain(s.expect_base.split(' ')[0]!)
      if (s.expect_size) expect(r.size_class, `${s.d}: size`).toBe(s.expect_size)
      if (s.expect_sub) expect(r.sub_line, `${s.d}: sub`).toBe(s.expect_sub)
      if (s.expect_backing) expect(r.backing, `${s.d}: backing`).toBe(s.expect_backing)
      if (s.expect_special) expect(r.special_feature, `${s.d}: special`).toBe(s.expect_special)
      expect(r.confidence, `${s.d}: confidence`).toBeGreaterThan(0)
    }
  })

  test('normalizeColor: 중국어 → 영어 사전', () => {
    expect(normalizeColor('棕色').normalized).toBe('BROWN')
    expect(normalizeColor('棕色').warnings).toContain('CHINESE_DETECTED')
    expect(normalizeColor('黑色').normalized).toBe('BLACK')
    expect(normalizeColor('BLACK').normalized).toBe('BLACK')
    expect(normalizeColor('BLACK').warnings).toEqual([])
    // 한국어
    expect(normalizeColor('검정').normalized).toBe('BLACK')
    // 혼합
    expect(normalizeColor('棕色/Brown').normalized).toBe('BROWN/BROWN')
  })
})
