export const LIMITS = {
  USERNAME_REGEX: /^[a-z0-9_]{4,20}$/,
  NICKNAME_REGEX: /^[가-힣a-zA-Z0-9]{2,20}$/,
  EMAIL_MAX: 255,
  PASSWORD_MIN: 8,
  PASSWORD_MAX: 64,
  PASSWORD_MAX_BYTES: 72,
  BOARD_NAME_MAX: 255,
  BOARD_DESC_MAX: 255,
  POST_TITLE_MAX: 255,
  POST_CONTENT_MAX: 10000,
  COMMENT_CONTENT_MAX: 1000,
  SEARCH_KEYWORD_MAX: 100,
  IMAGE_MAX_BYTES: 5 * 1024 * 1024,
} as const

export function utf8ByteLength(value: string): number {
  return new TextEncoder().encode(value).length
}

export function validatePassword(value: string): string | null {
  if (!value || !value.trim()) return '비밀번호를 입력해주세요.'
  if (value.length < LIMITS.PASSWORD_MIN || value.length > LIMITS.PASSWORD_MAX) {
    return `비밀번호는 ${LIMITS.PASSWORD_MIN}자 이상 ${LIMITS.PASSWORD_MAX}자 이하로 입력해주세요.`
  }
  if (utf8ByteLength(value) > LIMITS.PASSWORD_MAX_BYTES) {
    return `비밀번호는 UTF-8 기준 ${LIMITS.PASSWORD_MAX_BYTES}바이트 이하로 입력해주세요.`
  }
  return null
}

// label: 오류 문구에 쓸 이름(예: '새 비밀번호')
export function validatePasswordConfirm(password: string, confirm: string, label = '비밀번호'): string | null {
  return password === confirm ? null : `${label}가 일치하지 않습니다.`
}

export function validateUsername(value: string): string | null {
  if (!value || !value.trim()) return '아이디를 입력해주세요.'
  if (!LIMITS.USERNAME_REGEX.test(value)) {
    return '아이디는 영문 소문자·숫자·밑줄(_) 4~20자로 입력해주세요.'
  }
  return null
}

export function validateNickname(value: string): string | null {
  if (!value || !value.trim()) return '닉네임을 입력해주세요.'
  if (!LIMITS.NICKNAME_REGEX.test(value)) {
    return '닉네임은 한글·영문·숫자 2~20자로 입력해주세요.'
  }
  return null
}

export function validateEmail(value: string): string | null {
  if (!value || !value.trim()) return '이메일을 입력해주세요.'
  if (value.length > LIMITS.EMAIL_MAX) {
    return `이메일은 ${LIMITS.EMAIL_MAX}자 이하로 입력해주세요.`
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
    return '이메일 형식이 올바르지 않습니다.'
  }
  return null
}
