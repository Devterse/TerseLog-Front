// 브라우저 탭 제목. 화면 이름이 없으면(홈) 사이트 이름만 쓴다
export function setPageTitle(name?: string) {
  document.title = name ? `${name} — TerseLog` : 'TerseLog'
}
