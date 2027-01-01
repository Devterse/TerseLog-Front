# TerseLog Front

[TerseLog 백엔드 API](https://github.com/Devterse/TerseLog)와 연동되는 Vue 3 + TypeScript + Tailwind CSS v4 프론트엔드입니다.

## 기술 스택
- **Vue 3** (`<script setup>` Composition API) + **TypeScript**
- **Tailwind CSS v4** (`@tailwindcss/vite`, `@tailwindcss/typography`) — "Midnight" 미니멀 다크 UI(기본 다크) + 라이트/다크 모드
- **Vite** (개발 서버 포트 `5173`, `/api` 및 `/images` 프록시 지원)
- **Vue Router 4** + **Pinia 3**
- **Axios** (HttpOnly Refresh Token 쿠키 기반 단일-비행 자동 갱신 인터셉터)
- **markdown-it** (`html: false`) + **DOMPurify** (백엔드 XSS 방어 명세 준수), **highlight.js** (코드 블록 색)

## 시작하기

```bash
npm install
cp .env.example .env
npm run dev
```

- 개발 서버: `http://localhost:5173` (백엔드의 이메일 인증·비밀번호 재설정 링크 기본 주소 `http://localhost:5173/verify-email`, `http://localhost:5173/password-reset`과 일치)
- 기본 프록시 대상: `http://localhost:8080` (`VITE_API_PROXY_TARGET`으로 변경 가능)

### 타입 체크·테스트·빌드
```bash
npm run type-check
npm test            # Vitest. 가짜 API 응답을 쓰므로 백엔드가 없어도 된다
npm run build
```

## 환경 변수
| 변수 | 설명 | 기본값 |
|---|---|---|
| `VITE_API_BASE_URL` | API 서버 절대 주소 (로컬 프록시 사용 시 비워둠) | 개발 `""`, 운영 빌드 `https://api.terselog.com` |
| `VITE_API_PROXY_TARGET` | Vite 개발 서버의 `/api`, `/images` 프록시 대상 | `http://localhost:8080` |

운영 빌드(`npm run build`)는 `.env.production`의 `VITE_API_BASE_URL=https://api.terselog.com`을 씁니다. 다른 서버로 빌드하려면 같은 이름의 환경변수를 줍니다.

## 배포
Cloudflare Workers에 올리는 방법과 보안 헤더 설명은 [`docs/deploy.md`](docs/deploy.md)에 있습니다.

## 연동된 백엔드 API 요약
- **인증 (`/api/v1/auth`)**: 로그인, 단일-비행 Access Token 자동 갱신(`/refresh`), 로그아웃, 모든 기기 로그아웃(`/logout-all`), 이메일 인증 요청/확인(`/email-verification`), 비밀번호 재설정 요청/확인(`/password-reset`)
- **소셜 로그인 (`/api/v1/auth/oauth`)**: 쓸 수 있는 제공자(`/providers`), 구글·GitHub 로그인 시작·완료(`/{provider}/start`, `/{provider}/login`), 처음 온 사람의 가입(`/signup`), 연결된 계정(`/accounts`), 비밀번호 없는 회원의 탈퇴(`/{provider}/withdraw`). 돌아오는 화면은 `/oauth/callback/:provider`
- **회원·자격증명 (`/api/v1/users`)**: 회원가입, 내 정보 조회(`/me`), 닉네임 수정, 이메일 변경(`/{id}/account`), 비밀번호 변경(`/{id}/password`), 회원 탈퇴(`DELETE /{id}`), 관리자 회원 목록·권한 변경(`/{id}/role`)
- **게시판 (`/api/v1/boards`)**: 공개 목록 조회 및 관리자 등록·수정·삭제 (`writePermission: USER | ADMIN`, 메뉴에 보이는 `icon` 지원)
- **게시글 (`/api/v1/boards/{boardId}/posts`, `/api/v1/posts`, `/api/v1/posts/{postId}`)**: 메인페이지의 새 글과 전체 검색(`GET /api/v1/posts`, 최근순), 게시판 안 검색(`TITLE`/`CONTENT`), 정렬(`RECENT`/`COMMENT`/`HITS`), 페이징, 마크다운 작성·수정·삭제, 공개 범위(`visibility: PUBLIC | PRIVATE`, 나만 보기), 이전 글·다음 글(`/{postId}/adjacent`). 공유 미리보기는 `worker/`가 `?countView=false`로 읽음
- **댓글 (`/api/v1/posts/{postId}/comments`)**: 부모 댓글(최신순)·대댓글(오래된 순) 페이징 조회, 작성·수정·삭제, 삭제 표시 부모 댓글 처리
- **임시저장 (`/api/v1/drafts`)**: 새 글 자동 저장(10초마다, 다른 화면으로 갈 때), 목록(`/drafts` 화면), 이어 쓰기(`/boards/{boardId}/write?draft={id}`), 삭제. 게시할 때 `draftId`를 함께 보내 지운다
- **일정 (`/api/v1/schedules`)**: 달력(`/schedule`)에서 기간 조회, 추가·수정·삭제, 반복, 알림 시간
- **알림 (`/api/v1/notifications`)**: 읽지 않은 수(1분마다), 최근 목록, 읽음·모두 읽음, 알림 설정(사이트·이메일)
- **이미지 (`/api/v1/images`)**: JPEG/PNG(최대 5MB) 드래그·붙여넣기·파일 선택 업로드 및 삭제. 공개되지 않은 이미지(나만 보기 글, 임시저장)는 토큰을 붙여 받아 본인에게만 보여 줌
