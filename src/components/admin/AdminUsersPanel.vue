<script setup lang="ts">
import { computed, onActivated, ref } from 'vue'
import { userApi } from '@/api/user'
import WithdrawUserModal from '@/components/admin/WithdrawUserModal.vue'
import AlertBox from '@/components/base/AlertBox.vue'
import BaseBadge from '@/components/base/BaseBadge.vue'
import BaseButton from '@/components/base/BaseButton.vue'
import BaseCard from '@/components/base/BaseCard.vue'
import LoadingState from '@/components/base/LoadingState.vue'
import PaginationBar from '@/components/PaginationBar.vue'
import { useRequest } from '@/composables/useRequest'
import { useAuthStore } from '@/stores/auth'
import { useToastStore } from '@/stores/toast'
import type { Role, UserResponse } from '@/types/api'
import { avatarInitial } from '@/utils/avatar'
import { getErrorMessage } from '@/utils/error'

const auth = useAuthStore()
const toast = useToastStore()

const {
  data: usersPage,
  loading,
  error,
  execute: loadUsers,
} = useRequest(async (page: number) => (await userApi.getAll({ page, size: 15 })).data, {
  fallbackError: '회원 목록을 불러오지 못했습니다.',
  // 실패해도 이전 목록·총원·현재 페이지를 유지한다
  keepDataOnError: true,
})

const withdrawTarget = ref<UserResponse | null>(null)

// 현재 페이지가 보여주는 범위(예: 1–15 / 128)
const rangeLabel = computed(() => {
  const p = usersPage.value
  if (!p || p.totalElements === 0) return null
  const start = (p.page - 1) * p.size + 1
  const end = Math.min(p.page * p.size, p.totalElements)
  return `${start}–${end} / ${p.totalElements}`
})

function reloadCurrentPage() {
  return loadUsers(usersPage.value?.page ?? 1)
}

function getUserRole(user: UserResponse): Role {
  return user.roles.includes('ADMIN') ? 'ADMIN' : 'USER'
}

async function toggleUserRole(target: UserResponse) {
  const nextRole: Role = getUserRole(target) === 'ADMIN' ? 'USER' : 'ADMIN'
  const confirmMsg =
    nextRole === 'ADMIN'
      ? `${target.nickname}(${target.username})님에게 ADMIN 권한을 부여할까요?`
      : `${target.nickname}(${target.username})님의 ADMIN 권한을 회수할까요? (대상 회원의 기존 세션이 무효화됩니다)`

  if (!window.confirm(confirmMsg)) return

  try {
    await userApi.changeRole(target.id, { role: nextRole })
    toast.success(`권한이 ${nextRole}로 변경되었습니다.`)
    await reloadCurrentPage()
  } catch (e) {
    toast.error(getErrorMessage(e, '권한 변경에 실패했습니다.'))
  }
}

function onWithdrawn() {
  withdrawTarget.value = null
  reloadCurrentPage()
}

// AdminView의 KeepAlive 안에서 탭이 열릴 때마다 호출된다. 목록이 없을 때(첫 진입·이전 실패)만 불러온다
onActivated(() => {
  if (!usersPage.value) loadUsers(1)
})
</script>

<template>
  <BaseCard as="section" padding="none" class="overflow-hidden" aria-label="회원 목록">
    <div class="flex flex-wrap items-center justify-between gap-3 border-b border-line px-[18px] py-3.5">
      <h2 class="text-sm font-medium text-fg">
        전체 회원 <span class="font-mono text-subtle">{{ usersPage?.totalElements ?? 0 }}</span>
      </h2>
      <span v-if="rangeLabel" class="font-mono text-xs text-subtle">{{ rangeLabel }}</span>
    </div>

    <LoadingState v-if="loading && !usersPage" message="회원 목록을 불러오는 중..." padding="lg" />
    <div v-else-if="error" class="p-[18px]">
      <AlertBox>{{ error }}</AlertBox>
    </div>

    <template v-else-if="usersPage">
      <p v-if="usersPage.content.length === 0" class="px-6 py-14 text-center text-sm text-muted">
        회원이 없습니다.
      </p>
      <div v-else class="overflow-x-auto">
        <table class="w-full min-w-[720px] border-collapse text-left text-sm">
          <thead>
            <tr class="text-xs text-subtle">
              <th scope="col" class="px-[18px] py-2.5 font-medium">회원</th>
              <th scope="col" class="px-[18px] py-2.5 font-medium">이메일</th>
              <th scope="col" class="px-[18px] py-2.5 font-medium">인증</th>
              <th scope="col" class="px-[18px] py-2.5 font-medium">권한</th>
              <th scope="col" class="px-[18px] py-2.5 text-right font-medium">작업</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="u in usersPage.content" :key="u.id" class="border-t border-line transition-colors hover:bg-surface">
              <td class="px-[18px] py-3.5">
                <span class="flex items-center gap-2.5">
                  <span
                    class="inline-flex size-7 shrink-0 items-center justify-center rounded-full border border-line bg-surface-2 text-xs font-semibold text-fg"
                    aria-hidden="true"
                  >
                    {{ avatarInitial(u.nickname) }}
                  </span>
                  <span class="flex min-w-0 flex-col">
                    <span class="font-medium text-fg">{{ u.nickname }}</span>
                    <span class="font-mono text-xs text-subtle">@{{ u.username }}</span>
                  </span>
                </span>
              </td>
              <td class="px-[18px] py-3.5 text-fg-2">{{ u.email }}</td>
              <td class="px-[18px] py-3.5">
                <span
                  class="inline-flex items-center gap-1.5 text-[13px]"
                  :class="u.emailVerified ? 'text-success' : 'text-muted'"
                >
                  <span
                    class="size-1.5 rounded-full"
                    :class="u.emailVerified ? 'bg-success' : 'bg-muted'"
                    aria-hidden="true"
                  />
                  {{ u.emailVerified ? '인증됨' : '미인증' }}
                </span>
              </td>
              <td class="px-[18px] py-3.5">
                <BaseBadge :variant="getUserRole(u) === 'ADMIN' ? 'accent' : 'default'">{{ getUserRole(u) }}</BaseBadge>
              </td>
              <td class="whitespace-nowrap px-[18px] py-3.5 text-right">
                <span class="inline-flex items-center gap-1">
                  <BaseButton
                    variant="secondary"
                    size="xs"
                    :disabled="auth.user?.id === u.id"
                    @click="toggleUserRole(u)"
                  >
                    {{ getUserRole(u) === 'ADMIN' ? 'USER로 변경' : 'ADMIN 부여' }}
                  </BaseButton>
                  <BaseButton
                    variant="danger-ghost"
                    size="xs"
                    :disabled="auth.user?.id === u.id"
                    @click="withdrawTarget = u"
                  >
                    탈퇴
                  </BaseButton>
                </span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div v-if="usersPage.totalPages > 1" class="border-t border-line px-[18px] py-3">
        <PaginationBar
          compact
          :page="usersPage.page"
          :total-pages="usersPage.totalPages"
          @change="loadUsers"
        />
      </div>
    </template>

    <WithdrawUserModal
      :target="withdrawTarget"
      @close="withdrawTarget = null"
      @withdrawn="onWithdrawn"
    />
  </BaseCard>
</template>
