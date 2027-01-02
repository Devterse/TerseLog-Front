# CLAUDE.md

TerseLog 블로그의 **브라우저 SPA 프론트엔드**(Vue 3). 백엔드 REST API는 별도 저장소 `Devterse/TerseLog`(이하 **백엔드**)에 있다.
- **백엔드 위치**: 아래 순서로 찾아 처음 있는 것을 쓴다. 이 문서와 `.claude/`의 "백엔드", `<백엔드>`는 모두 이 위치를 뜻한다.
  1. `/Users/ooks/Documents/workspace/TerseLog` (Mac)
  2. 프론트 저장소 루트 기준 `../TerseLog` (클라우드처럼 두 저장소를 나란히 받은 환경)
  3. 둘 다 없으면 GitHub `https://github.com/Devterse/TerseLog`의 `main`을 프로젝트 밖 임시 폴더에 clone해 읽는다. 이것도 안 되면 추측하지 말고 "백엔드 확인 불가"로 보고한다.
- 배포 계획: 프론트는 Cloudflare Workers 정적 파일(`terselog.com`), 백엔드는 Oracle Cloud(`api.terselog.com`). 같은 사이트여야 Refresh Token 쿠키(`SameSite=Strict`·`Secure`)가 전달된다. 배포 방법과 설정 파일은 `docs/deploy.md`.
모든 답변과 보고는 **한국어**로 한다.

## 문서 구성
- **이 문서**는 프론트 작업의 규칙이다.
- **API 계약의 원본은 백엔드다.** 프론트 타입·호출은 백엔드 코드에 맞춘다(아래 "API 계약").
  - 백엔드 `CLAUDE.md` "응답", "RESTful API 설계", "API 계약(호환성)" 절
  - 백엔드 `docs/*.md`: `auth.md`, `user.md`, `post.md`(본문 형식과 XSS 포함), `image.md`, `environment.md`
  - 백엔드 컨트롤러 `src/main/java/com/devterse/terselog/api/<도메인>/controller/*Controller.java`, DTO `.../<도메인>/dto/**`, 응답 코드 `XxxCode` enum
- **판단 방법**(원인 분석, "문제인가" 판단, 리뷰)은 백엔드 `.claude/analysis-procedure.md`의 **1장(판단 원칙), 3장(단계별 절차), 6장(실수 기록), 7장(보고 형식)** 을 따른다. 2장 일부와 4·5장(패키지 의존)은 백엔드 전용이라 적용하지 않는다. 프론트 판단 기준은 이 문서 "코드 규칙"이다.

## 기술 스택
- Vue 3.5 (`<script setup lang="ts">` Composition API만), TypeScript 5.7 `strict` + `noUnusedLocals/Parameters`
- Vite 6 (dev 포트 `5173` strictPort, `/api`·`/images` → `VITE_API_PROXY_TARGET` 프록시)
- Vue Router 4 (`createWebHistory`, 라우트 전부 lazy import), Pinia 3 (setup store)
- Tailwind CSS v4 (`@tailwindcss/vite`, `@tailwindcss/typography`, `dark` = `.dark` 클래스 variant) — 설정 파일 없이 `src/styles/main.css`의 `@theme`/`@custom-variant`
- Axios, markdown-it(`html: false`) + highlight.js(코드 색, 필요한 언어만) + DOMPurify, @lucide/vue 아이콘
- `package.json`의 `overrides`는 `@tailwindcss/typography`가 고정한 `postcss-selector-parser` 6.0.10의 보안 경고 때문이다. typography가 6.1.6 이상을 쓰면 지운다
- 테스트는 Vitest + @vue/test-utils + jsdom(`vitest.config.ts`). 린터는 **없음**. 검증 수단은 `type-check`, `test`, `build`, 실제 기동 확인이다.

## 명령어
```bash
npm run dev          # 개발 서버 5173 (사람용. 에이전트는 아래 "실행 공통 규칙"의 자기 포트 사용)
npm run type-check   # vue-tsc -b --noEmit. 성공 시 출력 없음
npm test             # vitest run. 백엔드 없이 돈다. 일부만: npx vitest run src/api
npm run test:watch   # 고칠 때마다 다시 실행
npm run build        # vue-tsc -b && vite build → dist/
```

## 구조
```
src/
  api/        도메인별 API 모듈(auth, user, board, post, draft, comment, image, oauth, schedule, alert) + client.ts(axios, 인터셉터)
  types/api.ts  백엔드 요청/응답 DTO의 TS 미러 (단일 파일)
  stores/     auth(토큰·사용자·권한 판단), board(게시판 목록 캐시), alert(알림 목록과 읽지 않은 수), settings(설정 창이 열렸는지와 고른 항목), theme, toast
  router/     라우트 + 전역 가드(requiresAuth / requiresAdmin / guestOnly, 최초 진입 시 auth.initialize(). 메인페이지 `/`는 로그인해야 열리고 게시판·글 주소는 공개), staleChunk(새 배포로 화면 파일이 없어진 옛 탭을 새 버전으로 다시 연다)
  views/      라우트 단위 화면
  components/ 재사용 UI(CommentSection, MarkdownBody(마크다운 본문과 코드 복사 버튼), MarkdownEditor, PaginationBar, ToastContainer)
    base/     기본 UI(BaseInput, BaseCheckbox, BaseSwitch(바로 적용되는 켜고 끄기), BaseSelect, BaseButton, IconButton, BaseModal, AlertBox, BaseCard, BaseBadge, BaseAvatar, SegmentedControl, LoadingState, EmptyState, ErrorState)
    auth/     로그인·가입 조각(AuthLayout(메뉴 없는 화면의 틀: 로고·제목·설명·맨 아래 링크), AuthLink(맨 아래 글자 링크), SocialLogin(둥근 구글·GitHub 버튼), ProviderIcon, NicknameField(가입할 때 닉네임 칸), AgeConfirm(가입할 때 나이 확인))
    admin/    관리자 화면 패널·모달(AdminBoardsPanel, AdminUsersPanel, BoardFormModal, BoardIconPicker(게시판 아이콘 고르기), WithdrawUserModal)
    board/    게시판 조각(BoardHeader, PostListItem, PostListToolbar, BoardIcon(메뉴·관리자 화면의 게시판 아이콘), boardIcons(아이콘 이름 ↔ 그림. 더하려면 백엔드 enum·types와 함께))
    comment/  댓글 조각(CommentComposer, CommentForm, CommentItem, fieldClass(입력칸 공통 모양))
    editor/   글쓰기 화면 조각(EditorToolbar, UploadedImageList, VisibilityPicker(모두에게 공개·나만 보기))
    home/     메인페이지 조각(HomeSearch(검색창), HomePostItem(글 한 줄), KeywordText(찾은 말 표시))
    menu/     사이트 메뉴(AppSidebar(1024px부터 왼쪽 사이드바. 줄이면 아이콘만 남고 기억한다), MobileMenu(그보다 좁으면 위쪽 줄과 아래에서 올라오는 메뉴), 둘이 함께 쓰는 AppLogo·SiteMenu(홈과 게시판)·MenuTip(줄인 사이드바에서 아이콘 옆에 뜨는 이름)·AccountMenu(맨 아래 사용자를 누르면 뜨는 내 메뉴)·AccountSheet(휴대폰에서 메뉴 맨 아래 사용자를 누르면 같은 창에 나오는 내 메뉴. 항목은 useAccountMenu), AlertBell(오른쪽 위 종과 읽지 않은 수), AlertPanel(알림 창. 내용은 AlertList). 라우트 meta `noMenu`(로그인·가입·비밀번호 재설정·이메일 인증·소셜 로그인 복귀)면 App이 그리지 않는다)
    post/     글 화면 조각(PostToc(목차), PostNav(이전 글·다음 글))
    schedule/ 일정 화면 조각(MonthCalendar(달력), DayAgenda(고른 날의 일정), UpcomingList(다가오는 일정), ScheduleModal(추가·수정 창), ReminderPicker(알림 시간 고르기))
    settings/ 설정 창(SettingsDialog(보던 화면 위에 뜨는 창과 항목 목록. `/settings`로 와도 메인페이지 위에 열린다), SettingsSection(제목·설명·오류가 있는 한 묶음), AccountForm, NicknameForm, PasswordForm, PasswordSetup(비밀번호가 없는 회원용), ScheduleAlertForm(일정 알림 켜고 끄기), DangerZone(모든 기기 로그아웃·탈퇴))
  composables/ useAccountMenu(내 메뉴의 항목과 로그아웃), useCalendar(일정 화면의 달·고른 날·조회), useAlertPolling(1분마다 읽지 않은 알림 확인), useRequest(조회 상태), useSubmit(제출 상태·필드 오류), useBoardQuery(게시판 목록 검색·정렬·페이지 ↔ URL 쿼리), useReadProgress(읽기 진행률), usePopover(버튼 옆에 뜨는 창의 포커스와 닫기), useScrollSpy(글 목차 활성 표시), useUserForm(설정 폼 입력값 ↔ auth.user, 고친 칸 유지), useComments(댓글·답글 조회와 등록·수정·삭제), usePostDraft(새 글의 임시저장·자동 저장. 저장 요청은 한 번에 하나), usePrivateImages(공개되지 않은 이미지를 토큰을 붙여 받아 보여 준다), useUnsavedGuard(저장하지 않은 내용이 있으면 떠나기 전에 저장하거나 확인)
  utils/      env(API_BASE_URL), error(ApiError·normalizeApiError·getErrorMessage), markdown(renderSafeMarkdown·extractHeadings), highlight(코드 색. 언어를 더하려면 여기에 등록), validation(LIMITS·입력 검증·안내 문구), date, calendar(일정의 날짜 계산. 한국 시간), reminder(알림 시간 이름), oauth(구글·GitHub 화면으로 이동·복귀), safeRedirect(같은 사이트 경로만 허용), pageTitle(탭 제목), avatar(avatarInitial), latestCall(마지막 호출만 반영), keyword(찾은 말로 글 나누기), pageQuery(주소의 페이지 번호), storage(브라우저에 남기는 화면 취향)
  test/       테스트 도우미(fakeApi), 소스 검사(sourceConvention.test.ts), 배포 설정 검사(deployConfig.test.ts). 테스트 파일은 대상 옆에 `*.test.ts`로 둔다
```
`worker/`(src 밖): Cloudflare에서 실행되는 코드. `/posts/*`·`/boards/*`의 HTML에 공유 미리보기 정보를 넣고 `/sitemap.xml`을 만든다. API가 실패해도 원래 화면을 그대로 줘야 하고, 서버 문자열은 `escapeHtml`을 거친다. `src`에서는 타입만 가져온다. 동작과 한도는 `docs/deploy.md` "공유 미리보기와 검색".

의존 방향: `views/components → stores → api → client`, `types`·`utils`는 어디서나. `api`는 `stores`를 import하지 않는다(client는 `bindAuthHandlers` 콜백으로 순환을 피한다).

## 코드 규칙

### API 호출
- HTTP 호출은 **`src/api/*` 모듈에서만** 한다. view·component·store에서 axios를 직접 쓰지 않는다. API 함수는 `client.ts`의 `api.get/post/put/patch/delete` 헬퍼(응답 본문 `ResponseDto<T>` 반환)로 쓴다.
- 인증이 필요한 호출은 `apiClient`, 토큰 갱신처럼 인터셉터를 타면 안 되는 호출만 `rawClient`.
- API 함수는 `ResponseDto<T>`를 반환하고, 호출부는 `res.data`를 쓴다. 쿼리 파라미터는 빈 값을 빼고 보낸다(`postApi.getList` 패턴). page는 **1부터**.
- 오류는 인터셉터가 `ApiError`(status, code, fieldErrors, traceId)로 정규화한다. 화면 분기는 **`code`로** 한다(`message` 문구는 계약이 아님). 검증 오류(`1001`)는 `fieldErrors`로 필드 옆에 표시한다.
- 401 → 단일 비행 refresh 후 1회 재시도는 `client.ts`에만 있다. 이 흐름을 다른 곳에 복제하지 않는다. refresh가 401이면 세션을 정리하고, 연결 실패·429·5xx면 세션을 유지한 채 오류를 던진다(세션 복원은 이후 요청이 성공하거나 화면을 이동할 때 `auth.initialize()`가 다시 시도한다).

### API 계약 (백엔드와의 동기화)
- 새 화면·필드를 만들기 전에 백엔드 컨트롤러·DTO·`XxxCode`를 읽어 URL, 메서드, 요청 필드(필수 여부), 응답 필드(null 가능 여부), 상태 코드, 응답 코드를 확인한다. 추측으로 타입을 만들지 않는다.
- `types/api.ts`는 백엔드 DTO의 필드명·타입·nullable을 그대로 따른다(Java `Long/Integer`→`number`, 날짜 `Instant`→`string`(UTC, 예: `2026-12-14T10:00:00Z`), nullable→`| null`).
- PUT은 수정 가능한 필드를 **모두** 보낸다(백엔드 규칙: 생략 = 400). 부분 변경은 백엔드의 PATCH 하위 경로를 쓴다.
- 백엔드에 없는 API가 필요하면 프론트에서 우회 구현하지 말고 "백엔드 변경 필요"로 보고한다. **프론트 에이전트는 백엔드 저장소를 수정하지 않는다.**
- README "연동된 백엔드 API 요약"은 연동 범위가 바뀌면 같은 변경에서 고친다.

### 보안
- 서버 문자열은 모두 신뢰할 수 없는 원문이다. 기본은 `{{ }}` 보간.
- `v-html`은 **`renderSafeMarkdown()`의 결과에만** 쓴다(`MarkdownBody` 한 곳. 글·미리보기는 이 컴포넌트를 쓴다). markdown-it `html: false`와 DOMPurify를 끄거나 우회하지 않는다.
- 사용자 입력 URL을 `href`/`src`에 바인딩할 때는 `http(s):`·상대 경로만 허용한다(`javascript:` 차단).
- Access Token은 **Pinia 메모리에만** 둔다. `localStorage`·`sessionStorage`·쿠키에 토큰·개인정보를 저장하지 않는다(현재 localStorage는 테마와 사이드바 줄임만, `utils/storage`로). Refresh Token은 HttpOnly 쿠키이므로 JS로 다루지 않는다.
- 배포 보안 헤더는 `public/_headers`다. 외부 스크립트·스타일·글꼴·API 주소를 추가하면 여기에도 넣고, `index.html`에 인라인 스크립트를 쓰지 않는다(CSP가 막는다. `src/test/deployConfig.test.ts`가 일부를 확인). `script-src`에 `unsafe-inline`·`unsafe-eval`을 넣지 않는다.
- 라우트 가드·`canWriteToBoard`·`canManageResource`는 **UX용**이다. 권한의 최종 판단은 서버이며, 403/401 응답도 화면에서 처리한다.

### Vue / TypeScript
- `<script setup lang="ts">`, `any` 금지(불가피하면 이유 주석), props/emits는 타입 기반 `defineProps<...>()`.
- 서버 상태는 화면 단위로 `loading / error / data`를 갖고, 빈 상태·오류 상태·로딩 상태를 모두 그린다.
- 라우트 파라미터 변경(같은 컴포넌트 재사용: `/boards/1`→`/boards/2`)에 반응하도록 `watch(() => route.params...)`로 다시 불러온다.
- 날짜·아바타·검증은 `utils/`의 기존 함수를 쓴다. 같은 로직을 view에 다시 만들지 않는다.
- 조회는 `useRequest`(마지막 호출만 반영), 폼 제출은 `useSubmit`(이중 제출 방지, `clearErrors()` → 클라이언트 검증 → `submit()` 순서)을 쓴다. 오류 문구는 `getErrorMessage(err, fallback)`로 만든다(5xx면 문의용 오류 번호 `traceId`가 붙는다).
  - 예외: 오류를 토스트로만 보여주는 동작(삭제, 댓글 등록 등)과 오류 `code`로 분기하는 제출(LoginView `a022`)은 `try/catch` + `getErrorMessage`를 쓴다.

### 테스트
- 깨지면 위험한 동작(인증·토큰 갱신, 입력값 보존, XSS, 권한 가드, 늦은 응답·이중 제출)부터 쓴다. 개수·커버리지 수치는 목표가 아니다. 버그를 고칠 때는 수정 전 코드에서 실패하는 테스트를 함께 넣는다.
- 한 테스트는 한 동작을 확인하고, 이름은 기대하는 동작으로 쓴다. class·내부 함수 호출이 아니라 화면 값·요청·상태를 본다.
- API는 `createFakeApi()`로 응답한다(axios 전송 단계만 바꾸므로 인터셉터·API 모듈·스토어는 실제 코드가 돈다). 응답 순서는 `deferred()`로 만들고 `setTimeout`으로 기다리지 않는다.
- 테스트를 통과시키려고 화면 동작을 바꾸거나 기대값을 약하게 하지 않는다. 버그를 찾으면 보고한다.

### UI / 스타일
- Tailwind 유틸리티 우선. 새 전역 CSS는 `main.css`에만, 반복되는 패턴일 때만.
- 입력·버튼·아이콘 버튼·모달·알림 박스·카드·배지·정렬/탭 토글(SegmentedControl)·로딩/빈/오류 상태는 `components/base/`를 쓴다. 같은 class 묶음을 화면에 다시 쓰지 않고, 변형이 필요하면 base 컴포넌트의 prop을 늘린다.
- 버튼 모양의 링크(보라 배경·테두리 링크 버튼)는 `<BaseButton :to="...">`로 그린다(RouterLink로 렌더된다). RouterLink에 버튼 class를 직접 쓰지 않는다. 작은 텍스트 링크는 `variant="link"`.
- 디자인은 "Midnight"(미니멀 다크, 바탕 위에 둥근 카드). **기본 테마는 다크**(저장값이 없으면 시스템 설정과 무관하게 다크), 라이트는 같은 구조로 옅은 회색 바탕에 흰 카드. 인증 화면만 카드 없이 `plain` 바탕(라이트 흰색)에 바로 그린다.
- 색은 `main.css`의 **시맨틱 토큰**만 쓴다: `canvas`·`plain`(인증 화면 바탕)·`elevated`·`surface`·`surface-2`·`line`·`line-strong`·`fg`·`fg-2`·`muted`·`subtle`·`accent`·`on-accent`(주요 버튼 글씨)·`danger`·`success`·`warning`·`danger-solid`·`on-danger`·`scrim`(모달 오버레이) (`bg-canvas`, `border-line`, `text-muted`, `bg-danger/8` 처럼 투명도 수식어 가능). 토큰은 라이트·다크가 자동 전환되므로 `dark:` 짝이 필요 없다. 원시 팔레트 클래스(`slate-*`, `indigo-*`, `bg-white`, 하드코딩 hex)·인라인 style 색은 쓰지 않는다. 라이트·다크 둘 다 확인한다.
- 공용 유틸 클래스: `.text-gradient`(큰 제목), `.glass`(휴대폰 위쪽 줄), `.thin-scroll`/`.no-scrollbar`(스크롤 영역), `.prose`(마크다운 본문 — 토큰 색이 플러그인 색보다 우선). 폰트는 `font-sans`(Inter + Pretendard), 숫자·코드·메타는 `font-mono`(JetBrains Mono).
- 제목 규칙: 게시판 h1은 그라데이션 없이 `text-[28px] sm:text-[34px] font-bold`, 인증 화면(로그인·회원가입·비밀번호 재설정·이메일 인증·소셜 로그인 복귀)은 `AuthLayout`으로 그린다(h1도 그 안에 있다), 관리자 화면 h1은 `.text-gradient text-[28px] font-semibold tracking-[-0.04em]`로 통일한다.
- base 변형으로 해결한다: 빨간 글자 버튼은 `BaseButton variant="danger-ghost"`(투명)/`"danger-outline"`(테두리), 입력 옆 버튼은 `size="field"`(40px), select는 `BaseSelect`, 카드 안 빈 상태는 `EmptyState size="sm"`, 카드 안 페이지 바는 `PaginationBar compact`. important(`!`)로 base 모양을 덮어쓰지 않는다.
- 아바타는 `BaseAvatar`(이름 첫 글자, 중립 원, 색 그라데이션 없음)를 쓴다. 크기는 `size` prop으로 고른다.
- 모바일(≤640px)에서 가로 스크롤이 생기지 않게 한다. 아이콘 버튼에는 `aria-label`.
- 사용자 알림은 `stores/toast`로 한다(`alert()` 금지).

### 자동 소스 검사와 정리
- `src/test/sourceConvention.test.ts`가 `npm test`와 CI에서 `src`·`worker`의 소스를 검사한다.
  - 함수 코드 30줄 이하(빈 줄·주석·안쪽 함수 제외, `useXxx`와 스토어는 안의 함수만), 이어진 주석 8줄 이하
  - 같은 코드·화면 태그 6줄 이상 반복 금지(`src/types/`는 백엔드 DTO를 옮긴 것이라 제외)
  - 의존 방향과 axios를 쓰는 곳, 다른 파일이 쓰지 않는 `export`, 원시 색(`dark:`·팔레트·hex)
  - 주석·문서가 가리키는 파일과 `함수()`가 실제로 있는지, 위 "구조" 목록에 빠진 파일이 없는지
- 걸리면 코드를 고친다. **기준 숫자를 늘리거나 예외를 추가해 통과시키지 않는다.**
- 기능·이름·조건을 바꾸면 그 때문에 낡은 주석·문서와 겹치게 된 코드를 **같은 변경에서** 고친다.
- 자동으로 못 잡는 것은 정리 분석 때 `docs/cleanup-checklist.md`를 매번 전부 본다. 알고도 미룬 것은 사용자에게 말하고 그 목록에 적는다.

## 완료 기준 (Definition of Done)
| 변경 종류 | 확인 |
|---|---|
| 모든 코드 변경 | `npm run type-check`, `npm test`, `npm run build` 통과, 이번 변경으로 낡은 설명·중복 없음 |
| API 호출·타입 변경 | 백엔드 컨트롤러·DTO·`XxxCode`와 대조(contract-checker 또는 직접), README API 요약 갱신 여부 |
| 화면·라우트 변경 | 실제 기동 확인(qa): 해당 라우트 렌더, 로딩/빈/오류 상태, 라이트·다크, 모바일 폭 |
| 인증·권한 흐름 | 비로그인/USER/ADMIN 각각의 가드 동작, 401 갱신·재시도, 403 표시 |
| 마크다운·`v-html`·URL 바인딩 | 보안 규칙 재확인, XSS 페이로드(`<img onerror>`, `javascript:` 링크) 무력화 |

## 에이전트 팀 (`.claude/agents/`)
| 에이전트 | 역할 | 코드 수정 | 모델 |
|---|---|---|---|
| `analyst` | 요구사항·버그 분석, 백엔드 API 확인, 작업 계획 | X | 기본 |
| `contract-checker` | 프론트 `types/api.ts`·`api/*` ↔ 백엔드 컨트롤러·DTO·코드 대조 | X | sonnet |
| `developer` | `src/` 구현·수정 | O | 기본 |
| `reviewer` | 정확성·보안(XSS/토큰)·Vue 패턴·UI 규칙 리뷰, 승인 판정 | X | 기본 |
| `qa` | type-check·test·build·실제 기동(자기 포트) 검증, 화면 시나리오 확인 | X(임시 파일만) | sonnet |

- 기본 흐름: `analyst → developer → (reviewer ∥ qa) → 수정 필요 시 developer(최대 2회)`. `/team-flow <요청>`으로 실행한다.
- 백엔드 API가 바뀌었을 때: `/api-sync [범위]` = `contract-checker → developer → reviewer ∥ qa`.
- 간단한 수정(한두 파일, 원인 명확)은 analyst를 생략한다. API를 새로 쓰거나 바꾸는 작업은 analyst 또는 contract-checker 중 하나는 반드시 거친다.
- 서브에이전트는 이전 대화를 보지 못하므로 메인 세션이 요청 원문·계획·변경 파일 목록을 프롬프트에 그대로 넘긴다(양식: `.claude/skills/team-flow/SKILL.md`).
- 리뷰 범위는 **developer가 보고한 변경 파일**이다. `*.md`만 바뀐 작업은 가벼운 리뷰이고 qa를 띄우지 않는다.

### 실행 공통 규칙 (모든 에이전트)
- **백엔드 저장소는 읽기 전용**이다. 백엔드 앱을 띄우거나 끄지 않는다. 백엔드가 필요한 확인에서 `http://localhost:8080`이 응답하지 않으면 "환경"으로 분류하고 넘어간다.
- **dev 서버**: 5173은 사람용이다. 에이전트는 `npx vite --port <자기 포트> --strictPort`(qa 기본 `15173`)로 띄우고, 끝나면 `lsof -ti tcp:<자기 포트> | xargs kill`로 **자기 포트만** 끈다. `pkill`·`killall` 금지. 포트가 사용 중이면 남의 것이므로 다른 포트를 쓴다.
- **`dist/`·`node_modules/`** 는 결과물이다. 손으로 고치지 않는다. 의존성 추가(`npm install <pkg>`)는 직접 하지 말고 이유와 함께 제안한다.
- **작업 트리**: 이번 작업 범위의 파일만 고친다. 작업 전부터 있던 미커밋 변경(`git status --short`의 베이스라인)은 건드리지 않는다. 변경 파일 목록은 보고서에 빠짐없이 적는다(리뷰 범위가 된다). 파일 이름 변경·이동은 `git mv`로 한다.
- **Git**: 원격은 `github.com/Devterse/TerseLog-Front`(public, 기본 브랜치 `main`). 커밋·push·브랜치 조작은 사용자가 요청할 때만 메인 세션이 한다(서브에이전트는 하지 않는다). force push 금지. 공개 저장소이므로 비밀값·`.env`를 커밋하지 않는다.
- **CI**: `.github/workflows/ci.yml`이 PR과 `main` push마다 `npm ci` → `type-check` → `test` → `build` → `vite preview` 스모크(대표 라우트·에셋 200)를 실행한다. 로컬 완료 기준을 통과했어도 CI가 실패하면 완료가 아니다.
- **셸(macOS)**: BSD `sed`는 `-i ''`가 필요하다. 여러 파일 치환은 Edit 도구나 `perl -pi -e`로 하고, 뒤에 `grep`으로 남은 것이 없는지 확인한다.
- **임시 확인용 파일**은 scratchpad나 `/tmp`에 만들고, 프로젝트 안에 만들었다면 확인 뒤 지우고 보고한다.
