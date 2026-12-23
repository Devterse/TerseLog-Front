// 늦게 도착한 이전 호출의 결과를 무시하기 위한 도구.
// 호출할 때마다 새 번호를 발급하고, 돌려준 함수로 "아직 마지막 호출인지" 확인한다.
export function latestCall() {
  let current = 0
  return () => {
    const id = ++current
    return () => id === current
  }
}

// 키(예: parentId)마다 따로 마지막 호출을 추적한다
export function latestCallByKey<K>() {
  const calls = new Map<K, ReturnType<typeof latestCall>>()
  return (key: K) => {
    let next = calls.get(key)
    if (!next) {
      next = latestCall()
      calls.set(key, next)
    }
    return next()
  }
}
