// 고를 수 있는 브랜드 컬러. 실제 색 값은 styles/main.css의 [data-brand]에 있다
export const BRANDS = [
  { id: 'lavender', label: '연보라' },
  { id: 'blue', label: '파랑' },
  { id: 'green', label: '초록' },
  { id: 'pink', label: '분홍' },
  { id: 'orange', label: '주황' },
  { id: 'gray', label: '회색' },
] as const

export type BrandId = (typeof BRANDS)[number]['id']
