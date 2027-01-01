export const LIMITS = {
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
  SCHEDULE_TITLE_MAX: 100,
  SCHEDULE_MEMO_MAX: 1000,
  IMAGE_MAX_MB: 5,
} as const

// 입력칸 옆에 보여주는 안내
export const NICKNAME_HINT = '한글·영문·숫자 2~20자'
export const PASSWORD_HINT = `${LIMITS.PASSWORD_MIN}~${LIMITS.PASSWORD_MAX}자 (UTF-8 기준 ${LIMITS.PASSWORD_MAX_BYTES}바이트 이하)`

function utf8ByteLength(value: string): number {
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

export function validateNickname(value: string): string | null {
  if (!value || !value.trim()) return '닉네임을 입력해주세요.'
  if (!LIMITS.NICKNAME_REGEX.test(value)) {
    return `닉네임은 ${NICKNAME_HINT}로 입력해주세요.`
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

// 가입할 때 받는 필수 동의(SignupConsent)
export function validateTermsAgreed(agreed: boolean): string | null {
  return agreed ? null : '이용약관에 동의해야 가입할 수 있습니다.'
}

export function validateAgeConfirmed(confirmed: boolean): string | null {
  return confirmed ? null : '만 14세 이상만 가입할 수 있습니다.'
}
