// 첫 페인트 전에 저장된 테마를 적용한다(저장값이 light일 때만 dark 클래스 제거. 기본은 다크)
// index.html 안에 직접 쓰지 않는다. 보안 헤더(public/_headers의 CSP)가 인라인 스크립트를 막는다
try {
  if (localStorage.getItem('terselog-theme') === 'light') {
    document.documentElement.classList.remove('dark')
    document.documentElement.setAttribute('data-theme', 'light')
  }
} catch (e) {
  // 저장소 접근 불가 시 기본(다크) 유지
}
