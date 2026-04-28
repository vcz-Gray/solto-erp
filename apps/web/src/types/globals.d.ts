/**
 * 전역 타입 보강 — CSS / 정적 자산 import에 대한 ambient 선언
 * (tsconfig include 경로에 포함되어 자동 적용)
 */

// CSS / SCSS — side-effect import
declare module '*.css'
declare module '*.scss'
declare module '*.sass'

// 모듈식 CSS (필요 시)
declare module '*.module.css' {
  const classes: { readonly [key: string]: string }
  export default classes
}

// 외부 패키지의 CSS export 경로
declare module '@solto/ui/globals.css'
