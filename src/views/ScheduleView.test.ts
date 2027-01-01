import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import AlertList from '@/components/menu/AlertList.vue'
import { useAlertStore } from '@/stores/alert'
import { createFakeApi } from '@/test/fakeApi'
import type { ScheduleResponse } from '@/types/api'
import ScheduleView from '@/views/ScheduleView.vue'

const SCHEDULES = 'GET /api/v1/schedules'
const TODAY = '2027-01-14'

function schedule(id: number, title: string, date: string, overrides: Partial<ScheduleResponse> = {}): ScheduleResponse {
  return { id, title, memo: '', date, startDate: date, time: '10:00', repeat: 'NONE', reminders: ['ONE_HOUR'], ...overrides }
}

let api: ReturnType<typeof createFakeApi>
let view: VueWrapper
let saved: ScheduleResponse[]

beforeEach(() => {
  vi.useFakeTimers({ now: new Date(`${TODAY}T03:00:00Z`), toFake: ['Date'] })
  setActivePinia(createPinia())
  saved = [
    schedule(1, '치과', TODAY),
    schedule(2, '책 반납', '2027-01-18', { time: null, reminders: [] }),
    schedule(3, '운동', '2027-01-20', { startDate: '2027-01-06', repeat: 'WEEKLY' }),
    schedule(3, '운동', '2027-01-27', { startDate: '2027-01-06', repeat: 'WEEKLY' }),
    schedule(4, '여행', '2027-02-03'),
  ]
  api = createFakeApi()
  api.on(SCHEDULES, ({ params }) => ({
    data: saved.filter((s) => s.date >= String(params.from) && s.date <= String(params.to)),
  }))
})
afterEach(() => {
  view.unmount()
  vi.useRealTimers()
})

async function open(path = '/schedule') {
  const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/schedule', name: 'schedule', component: ScheduleView }] })
  await router.push(path)
  view = mount(ScheduleView, { global: { plugins: [router] }, attachTo: document.body })
  await flushPromises()
  return router
}

const section = (title: string) => view.findAll('section').find((s) => s.text().startsWith(title))!
const day = (label: string) => view.get(`button[aria-label^="${label} "]`)
const dialog = () => document.querySelector<HTMLElement>('[role="dialog"]')
const button = (name: string) => [...dialog()!.querySelectorAll('button')].find((b) => b.textContent?.trim() === name)!
const field = (id: string) => dialog()!.querySelector<HTMLInputElement>(`#${id}`)!
const pressed = () => [...dialog()!.querySelectorAll('[aria-pressed="true"]')].map((b) => b.textContent?.trim())

async function click(name: string) {
  button(name).click()
  await flushPromises()
}
async function fill(id: string, value: string) {
  field(id).value = value
  field(id).dispatchEvent(new Event('input'))
  await flushPromises()
}
async function openNew() {
  await view.findAll('button').find((b) => b.text() === '새 일정')!.trigger('click')
}

describe('일정 화면', () => {
  it('오늘 일정과 다가오는 일정을 보여준다. 반복 일정은 가장 가까운 하루만 나온다', async () => {
    await open()

    expect(view.get('h1').text()).toBe('1월 2027')
    expect(section('오늘').text()).toContain('10:00치과1시간 전 알림')
    expect(section('다가오는 일정').findAll('li').map((li) => li.text())).toEqual([
      '18책 반납월 · 종일',
      '20운동수 · 10:00',
      '3여행2월 3일 수 · 10:00',
    ])
  })

  it('달력에서 날을 고르면 그날 일정을 보여준다', async () => {
    await open()
    expect(day('1월 18일').attributes('aria-label')).toContain('일정 1개')

    await day('1월 18일').trigger('click')

    expect(section('18일 월요일').text()).toContain('책 반납')
  })

  it('다음 달로 넘기면 그 달의 일정을 읽고, 오늘 일정은 그대로 보인다', async () => {
    await open()

    await view.get('[aria-label="다음 달"]').trigger('click')
    await flushPromises()

    expect(view.get('h1').text()).toBe('2월 2027')
    expect(api.requests.at(-1)!.params).toEqual({ from: '2027-02-01', to: '2027-02-28' })
    expect(day('2월 3일').attributes('aria-label')).toContain('일정 1개')
    expect(section('오늘').text()).toContain('치과')
  })

  it('알림에서 열면 그날을 보여준다', async () => {
    await open('/schedule?date=2027-02-03')

    expect(view.get('h1').text()).toBe('2월 2027')
    expect(section('3일 수요일').text()).toContain('여행')
  })

  it('다른 달을 보다가 같은 알림을 다시 눌러도 그날을 보여준다', async () => {
    const router = await open('/schedule?date=2027-02-03')
    useAlertStore().items = [
      { id: 1, type: 'SCHEDULE', title: '여행', content: '하루 전이에요', link: '/schedule?date=2027-02-03', date: '2027-02-03', time: '10:00', read: true, createAt: '2027-01-14T00:00:00Z' },
    ]
    const list = mount(AlertList, { global: { plugins: [router] } })
    await view.get('[aria-label="이전 달"]').trigger('click')
    expect(view.get('h1').text()).toBe('1월 2027')

    await list.get('li button').trigger('click')
    await flushPromises()
    list.unmount()

    expect(view.get('h1').text()).toBe('2월 2027')
    expect(section('3일 수요일').text()).toContain('여행')
  })

  it('불러오지 못하면 다시 시도할 수 있다', async () => {
    api.on(SCHEDULES, () => ({ status: 500, code: '2000' }))
    await open()
    api.on(SCHEDULES, () => ({ data: [schedule(9, '돌아온 일정', TODAY)] }))

    await view.findAll('button').find((b) => b.text() === '다시 시도')!.trigger('click')
    await flushPromises()

    expect(section('오늘').text()).toContain('돌아온 일정')
  })
})

describe('일정 입력 창', () => {
  it('고른 날짜로 새 일정을 추가하고 달력을 새로 읽는다', async () => {
    api.on('POST /api/v1/schedules', ({ body }) => {
      saved.push(schedule(10, (body as ScheduleResponse).title, (body as ScheduleResponse).date))
      return { status: 201, data: 10 }
    })
    await open()
    await day('1월 21일').trigger('click')
    await openNew()
    await fill('schedule-title', ' 회의 ')
    await fill('schedule-time', '15:00')
    await click('하루 전')
    await click('추가')

    expect(api.requests.find((r) => r.method === 'POST')!.body).toEqual({
      title: '회의', memo: '', date: '2027-01-21', time: '15:00', repeat: 'NONE', reminders: ['ONE_HOUR', 'ONE_DAY'],
    })
    expect(dialog()).toBeNull()
    expect(section('21일 목요일').text()).toContain('회의')
  })

  it('밤 11시가 지나면 이미 지난 오늘 0시가 아니라 내일 0시로 채운다', async () => {
    vi.setSystemTime(new Date(`${TODAY}T23:20:00+09:00`))
    await open()
    await openNew()
    expect([field('schedule-date').value, field('schedule-time').value]).toEqual(['2027-01-15', '00:00'])

    await click('취소')
    await day('1월 21일').trigger('click')
    await openNew()
    expect([field('schedule-date').value, field('schedule-time').value]).toEqual(['2027-01-21', '00:00'])
  })

  it('종일로 바꾸면 시간 칸이 없어지고 종일에 맞는 알림만 보낸다', async () => {
    api.on('POST /api/v1/schedules', () => ({ status: 201, data: 10 }))
    await open()
    await openNew()
    await fill('schedule-title', '휴가')

    dialog()!.querySelector<HTMLInputElement>('[type="checkbox"]')!.click()
    await flushPromises()
    expect(field('schedule-time')).toBeNull()
    expect(pressed()).toEqual(['당일 오전 9시'])
    await click('추가')

    expect(api.requests.find((r) => r.method === 'POST')!.body).toMatchObject({ time: null, reminders: ['DAY_OF'] })
  })

  it('제목과 날짜가 비면 보내지 않고 칸 옆에 알린다', async () => {
    await open()
    await openNew()
    await fill('schedule-date', '')
    await click('추가')

    expect(dialog()!.textContent).toContain('제목을 입력해주세요.')
    expect(dialog()!.textContent).toContain('날짜를 골라주세요.')
    expect(api.requests.some((r) => r.method === 'POST')).toBe(false)
  })

  it('저장이 실패하면 적은 내용을 그대로 두고 이유를 보여준다', async () => {
    api.on('POST /api/v1/schedules', () => ({ status: 409, code: 's005', message: '일정이 너무 많습니다.' }))
    await open()
    await openNew()
    await fill('schedule-title', '회의')
    await click('추가')

    expect(dialog()!.textContent).toContain('일정이 너무 많습니다.')
    expect(field('schedule-title').value).toBe('회의')
  })

  it('반복 일정의 어느 날을 열어도 처음 열린 날을 고치고, 모든 날이 바뀐다고 알린다', async () => {
    api.on('PUT /api/v1/schedules/3', () => ({}))
    await open()
    await section('다가오는 일정').findAll('button')[1].trigger('click')

    expect(dialog()!.textContent).toContain('모든 날이 함께 바뀌어요')
    expect(field('schedule-date').value).toBe('2027-01-06')
    await click('안 함')
    await click('저장')

    expect(api.requests.find((r) => r.method === 'PUT')!.body).toMatchObject({ date: '2027-01-06', repeat: 'WEEKLY', reminders: [] })
  })

  it('삭제는 한 번 더 확인한 뒤에 한다', async () => {
    api.on('DELETE /api/v1/schedules/1', () => {
      saved = []
      return {}
    })
    await open()
    await section('오늘').get('li button').trigger('click')
    await click('삭제')
    expect(api.count('DELETE /api/v1/schedules/1')).toBe(0)

    await click('삭제하기')

    expect(dialog()).toBeNull()
    expect(section('오늘').text()).toContain('일정이 없어요.')
  })
})
