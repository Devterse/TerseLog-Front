// API 서버 주소(끝 슬래시 제거). 비어 있으면 같은 오리진(Vite 프록시)으로 요청한다.
export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '')
