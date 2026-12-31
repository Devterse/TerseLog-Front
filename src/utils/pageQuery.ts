// 백엔드 page는 32비트 정수라 넘으면 400이다
const MAX_PAGE = 2147483647

// 주소의 ?page= 값. 없거나 잘못된 값이면 1페이지
export function parsePage(value: unknown): number {
  const page = Number(value)
  return Number.isInteger(page) && page >= 1 ? Math.min(page, MAX_PAGE) : 1
}

// 없는 페이지(글이 지워져 줄었거나 주소를 고친 경우)를 열었을 때 대신 보여줄, 글이 남아 있는 마지막 페이지
export function lastExistingPage(requested: number, totalPages: number): number {
  return Math.max(1, Math.min(totalPages, requested - 1))
}
