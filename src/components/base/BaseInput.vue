<script setup lang="ts">
import { computed, ref, useAttrs, useId } from 'vue'
import { Eye, EyeOff } from '@lucide/vue'
import IconButton from '@/components/base/IconButton.vue'

// class는 루트 div에, 나머지 attrs(placeholder, autocomplete, maxlength, disabled 등)는 input에 붙인다
defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    label?: string
    type?: string
    error?: string | null
    // md 40px · lg 44px · xl 48px(테두리 없이 채운 큰 칸) · 2xl 56px(로그인·가입 화면)
    size?: 'md' | 'lg' | 'xl' | '2xl'
    id?: string
    // 라벨을 시각적으로 숨긴다(스크린리더에는 읽힘). placeholder만 보이는 폼용
    hideLabel?: boolean
    // 입력 아래 도움말(오류가 있으면 오류가 대신 보인다)
    hint?: string
    // 비밀번호 칸에 입력한 글자를 보는 눈 모양 버튼을 둔다
    revealable?: boolean
  }>(),
  {
    label: undefined,
    type: 'text',
    error: null,
    size: 'lg',
    id: undefined,
    hideLabel: false,
    hint: undefined,
    revealable: false,
  },
)

const model = defineModel<string>({ required: true })

const attrs = useAttrs()
const inputAttrs = computed(() => {
  const { class: _class, ...rest } = attrs
  return rest
})

const autoId = useId()
const inputId = computed(() => props.id ?? autoId)
const messageId = computed(() => `${inputId.value}-msg`)

const SIZE = {
  md: 'h-10 px-3 rounded-lg bg-surface text-sm',
  lg: 'h-11 px-3.5 rounded-[10px] bg-surface text-[15px]',
  xl: 'h-12 px-4 rounded-[14px] bg-surface-2 text-base',
  '2xl': 'h-14 px-5 rounded-[14px] bg-transparent text-base',
} as const

const revealed = ref(false)

const inputClass = computed(() => [
  'w-full border text-fg placeholder:text-subtle outline-none transition-[border-color,box-shadow]',
  'disabled:cursor-not-allowed disabled:opacity-60',
  SIZE[props.size],
  props.revealable && 'pr-14',
  props.error
    ? 'border-danger focus:ring-3 focus:ring-danger/15'
    : [
        props.size === 'xl' ? 'border-transparent' : 'border-line-strong',
        'focus:border-accent/55 focus:ring-3 focus:ring-accent/15',
      ],
])
</script>

<template>
  <div :class="attrs.class">
    <label
      v-if="label"
      :for="inputId"
      :class="hideLabel ? 'sr-only' : 'block mb-1.5 text-[13px] text-fg-2'"
    >
      {{ label }}
    </label>
    <div class="relative">
      <input
        :id="inputId"
        v-model="model"
        :type="revealed ? 'text' : type"
        :aria-invalid="error ? true : undefined"
        :aria-describedby="error || hint ? messageId : undefined"
        v-bind="inputAttrs"
        :class="inputClass"
      />
      <div v-if="revealable" class="absolute inset-y-0 right-1.5 flex items-center">
        <IconButton :label="revealed ? '비밀번호 숨기기' : '비밀번호 보기'" size="xl" @click="revealed = !revealed">
          <component :is="revealed ? EyeOff : Eye" :size="20" aria-hidden="true" />
        </IconButton>
      </div>
    </div>
    <p v-if="error" :id="messageId" class="mt-1.5 text-xs text-danger">{{ error }}</p>
    <p v-else-if="hint" :id="messageId" class="mt-1.5 text-xs text-muted">{{ hint }}</p>
  </div>
</template>
