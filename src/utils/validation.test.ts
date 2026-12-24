import { describe, expect, it } from 'vitest'
import { validateEmail, validateNickname, validatePassword, validateUsername } from '@/utils/validation'

describe.each([
  {
    name: '비밀번호',
    validate: validatePassword,
    valid: ['a'.repeat(8), 'a'.repeat(64), '가'.repeat(24)],
    // 한글 25자는 글자 수는 맞지만 UTF-8 75바이트라 72바이트를 넘는다
    invalid: ['', ' '.repeat(8), 'a'.repeat(7), 'a'.repeat(65), '가'.repeat(25)],
  },
  {
    name: '아이디',
    validate: validateUsername,
    valid: ['abcd', 'a_1'.repeat(6) + 'ab'],
    invalid: ['', 'abc', 'a'.repeat(21), 'Abcd', 'ab-cd', '한글아이디'],
  },
  {
    name: '닉네임',
    validate: validateNickname,
    valid: ['가나', 'Ab1', '가'.repeat(20)],
    invalid: ['', '가', '가'.repeat(21), '가 나', '닉네임!'],
  },
  {
    name: '이메일',
    validate: validateEmail,
    valid: ['a@b.co'],
    invalid: ['', 'a@b', 'a b@c.com', '@b.com', `${'a'.repeat(250)}@b.com`],
  },
])('$name 검증', ({ validate, valid, invalid }) => {
  it.each(valid)('허용: "%s"', (value) => {
    expect(validate(value)).toBeNull()
  })

  it.each(invalid)('거부: "%s"', (value) => {
    expect(validate(value)).toEqual(expect.any(String))
  })
})
