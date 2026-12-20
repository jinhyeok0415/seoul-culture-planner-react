import { describe, expect, it } from 'vitest'
import {
  translateAuthError,
  validateEmail,
  validateMemo,
  validateNickname,
  validatePassword,
  validatePasswordConfirm,
  validateVisitDate,
} from './validators'

describe('validateEmail', () => {
  it('빈 값이면 안내 메시지를 반환한다', () => {
    expect(validateEmail('')).toBe('이메일을 입력해 주세요.')
    expect(validateEmail('   ')).toBe('이메일을 입력해 주세요.')
  })
  it.each(['abc', 'a@b', '@b.com', 'a b@c.com', 'a@b .com'])('잘못된 형식 %s 을(를) 거부한다', (v) => {
    expect(validateEmail(v)).toContain('올바른 이메일 형식')
  })
  it('올바른 형식은 통과한다 (앞뒤 공백 허용)', () => {
    expect(validateEmail('user@example.com')).toBe('')
    expect(validateEmail('  user.name+tag@sub.example.co.kr ')).toBe('')
  })
})

describe('validatePassword', () => {
  it('빈 값 / 8자 미만 / 영문·숫자 누락을 구분해 안내한다', () => {
    expect(validatePassword('')).toBe('비밀번호를 입력해 주세요.')
    expect(validatePassword('abc123')).toContain('8자 이상')
    expect(validatePassword('abcdefgh')).toContain('영문과 숫자')
    expect(validatePassword('12345678')).toContain('영문과 숫자')
  })
  it('8자 이상 + 영문 + 숫자면 통과한다', () => {
    expect(validatePassword('Test1234!')).toBe('')
    expect(validatePassword('abcd1234')).toBe('')
  })
})

describe('validatePasswordConfirm', () => {
  it('비어 있거나 다르면 거부한다', () => {
    expect(validatePasswordConfirm('Test1234', '')).toContain('입력')
    expect(validatePasswordConfirm('Test1234', 'Test12345')).toBe('비밀번호가 일치하지 않습니다.')
  })
  it('같으면 통과한다', () => {
    expect(validatePasswordConfirm('Test1234', 'Test1234')).toBe('')
  })
})

describe('validateNickname', () => {
  it('빈 값과 20자 초과를 거부한다', () => {
    expect(validateNickname('  ')).toBe('닉네임을 입력해 주세요.')
    expect(validateNickname('가'.repeat(21))).toContain('20자 이하')
  })
  it('한글 1~20자는 통과한다', () => {
    expect(validateNickname('서울러')).toBe('')
    expect(validateNickname('가'.repeat(20))).toBe('')
  })
})

describe('validateMemo', () => {
  it('500자 이하는 통과, 초과는 거부한다', () => {
    expect(validateMemo('')).toBe('')
    expect(validateMemo('a'.repeat(500))).toBe('')
    expect(validateMemo('a'.repeat(501))).toContain('500자 이하')
  })
})

describe('validateVisitDate', () => {
  const event = { start_date: '2026-12-10', end_date: '2026-12-20' }
  it('비워 두는 것은 허용한다', () => {
    expect(validateVisitDate('', event)).toBe('')
  })
  it('행사 기간 안(경계 포함)이면 통과한다', () => {
    expect(validateVisitDate('2026-12-10', event)).toBe('')
    expect(validateVisitDate('2026-12-15', event)).toBe('')
    expect(validateVisitDate('2026-12-20', event)).toBe('')
  })
  it('기간 밖이면 거부한다', () => {
    expect(validateVisitDate('2026-12-09', event)).toContain('행사 기간')
    expect(validateVisitDate('2026-12-21', event)).toContain('행사 기간')
  })
  it('형식이 틀리면 거부한다', () => {
    expect(validateVisitDate('12/15/2026', event)).toContain('형식')
  })
})

describe('translateAuthError', () => {
  it('Supabase 영문 오류를 한국어로 바꾼다', () => {
    expect(translateAuthError('Invalid login credentials')).toBe('이메일 또는 비밀번호가 올바르지 않습니다.')
    expect(translateAuthError('User already registered')).toContain('이미 가입된 이메일')
    expect(translateAuthError('Email not confirmed')).toContain('인증')
    expect(translateAuthError('Failed to fetch')).toContain('네트워크')
  })
  it('알 수 없는 오류는 일반 안내로 대체하고 내부 메시지를 노출하지 않는다', () => {
    const msg = translateAuthError('some internal stack trace xyz')
    expect(msg).not.toContain('xyz')
    expect(msg).toContain('다시 시도')
  })
})

import { REVIEW_MAX, validateRating, validateReviewComment } from './validators'

describe('후기 검증', () => {
  it('별점은 1~5 정수만 허용한다', () => {
    for (const ok of [1, 2, 3, 4, 5, '3']) expect(validateRating(ok)).toBe('')
    for (const bad of [0, 6, -1, 2.5, '', null, undefined, 'abc']) expect(validateRating(bad)).not.toBe('')
  })

  it('한줄평은 300자까지', () => {
    expect(validateReviewComment('')).toBe('')
    expect(validateReviewComment('가'.repeat(REVIEW_MAX))).toBe('')
    expect(validateReviewComment('가'.repeat(REVIEW_MAX + 1))).toContain('300자 이하')
  })
})
