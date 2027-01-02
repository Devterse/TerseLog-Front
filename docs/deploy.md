# 화면 배포하기 (Cloudflare Workers)

`https://terselog.com`에 이 저장소의 화면을 올리는 안내서입니다. 서버(`api.terselog.com`)까지 포함한 전체 순서는 백엔드 저장소의 [처음 배포하기](https://github.com/Devterse/TerseLog/blob/main/docs/deploy.md)에 있고, 이 문서는 그중 8단계입니다. 서버보다 먼저 올려도 되지만, 서버가 켜지기 전에는 글 목록이 나오지 않습니다.

## 1. 프로젝트 만들기

1. Cloudflare → **Workers & Pages** → **Create application** → **From Git repository** → **Connect GitHub**
2. GitHub 화면이 뜨면 로그인하고 **Only select repositories**에서 `TerseLog-Front`만 골라 설치
3. Cloudflare로 돌아와 저장소 목록에서 `TerseLog-Front` 선택
4. 아래처럼 넣고 **Save and Deploy**(버튼이 **Deploy**로 보일 수도 있습니다)

| 항목 | 값 |
|---|---|
| Project name(Worker name) | `terselog-front` (**꼭 이 이름**. `wrangler.jsonc`의 `name`과 다르면 배포가 실패합니다) |
| Git branch(Production branch) | `main` |
| Build command | `npm run build` |
| Deploy command | `npx wrangler deploy` (처음부터 들어 있는 값) |
| Preview builds(main이 아닌 브랜치 빌드) | 끔 |
| Root directory(Path) | 처음 값 그대로 |
| 변수(Variables) | 비워 둠 |

변수를 넣을 필요가 없는 이유는 API 주소가 저장소의 `.env.production`에, Node 버전이 `.node-version`에 이미 있기 때문입니다. Preview builds를 끄는 이유는 시험용 주소에서는 서버에 연결되지 않아 볼 것이 없기 때문입니다.

몇 분 뒤 배포가 끝나면 `https://terselog-front.<계정 이름>.workers.dev`에서 화면이 열립니다. 이 시험용 주소에서는 화면만 보이고 글 목록과 로그인은 안 됩니다. 서버가 `terselog.com`에서 온 요청만 받기 때문이며 정상입니다.

## 2. 주소 연결하기

1. 만든 프로젝트 → 위쪽 **Domains** 탭 → **Add Domain**
2. 도메인 `terselog.com`을 고르고 **Subdomain** 칸은 **비워 둡니다**(비우면 `terselog.com` 그대로 연결됩니다). **Production**은 그대로 둡니다.
3. **Add domain**

DNS 기록과 인증서는 Cloudflare가 자동으로 만듭니다. DNS 화면에서 `terselog.com`(Name이 `@`)의 A·CNAME 기록을 손으로 먼저 만들지 마세요. 이미 CNAME 기록이 있으면 연결이 거절되니 그 기록을 지우고 다시 합니다.

## 3. 확인하기

- [ ] `https://terselog.com`이 열린다
- [ ] `https://terselog.com/login`을 주소창에 직접 넣어도 열린다
- [ ] 로그인한 뒤 새로고침해도 로그인이 유지된다(서버가 켜진 뒤)

**[Mac]** 터미널에서 보안 헤더가 붙었는지 봅니다. 한 줄이 나오면 됩니다.

```bash
curl -sI https://terselog.com | grep -i content-security-policy
```

## 공유 미리보기와 검색

**사이트 전체가 구글·네이버 검색에 나오지 않게 해 두었습니다.** `public/_headers`가 모든 주소에 `X-Robots-Tag: noindex`를 붙입니다. 주소를 아는 사람은 그대로 열 수 있고, 카카오톡 등의 공유 미리보기도 그대로 나옵니다.

- `public/robots.txt`로는 막지 않습니다. 막으면 검색 로봇이 페이지를 열지 못해 `noindex`를 읽지 못하고, 이미 등록된 주소가 검색에 남을 수 있습니다.
- 이미 등록된 페이지는 로봇이 다시 다녀간 뒤에 사라집니다. 빨리 지우려면 [Google Search Console](https://search.google.com/search-console)에 `terselog.com`을 등록하고 **Removals(삭제)**에서 요청합니다. 약 6개월 동안 숨기는 기능이고, 그사이 로봇이 `noindex`를 읽으면 계속 나오지 않습니다.
- API 주소(`api.terselog.com`)는 백엔드 `deploy/Caddyfile`이 같은 표시를 붙입니다.
- **다시 검색에 나오게 하려면** `public/_headers`와 백엔드 `deploy/Caddyfile`의 `X-Robots-Tag`를 지우고, `public/robots.txt`에 `Sitemap: https://terselog.com/sitemap.xml`을 적고, `src/test/deployConfig.test.ts`의 검사를 고칩니다.

카카오톡 같은 앱과 일부 검색 로봇은 화면의 JS를 실행하지 않습니다. 그래서 글·게시판 주소를 열면 Cloudflare에서 `worker/index.ts`가 먼저 실행되어, 서버(API)에서 읽은 제목·설명·이미지를 HTML에 넣어 줍니다. 설명은 본문 앞부분, 이미지는 글의 첫 이미지이고 없으면 `public/og-default.png`입니다.

- **서버가 꺼져 있거나 1.5초 안에 답하지 않으면** 미리보기 정보 없이 원래 화면을 그대로 줍니다.
- **없는 글·게시판**은 같은 화면을 404로 답합니다.
- **조회수는 늘지 않습니다.** 서버에 `countView=false`로 요청합니다(백엔드 `docs/post.md` "조회수").
- **`/sitemap.xml`**은 모든 게시판과 공개 글의 주소 목록입니다. 지금은 검색에서 뺐으므로 어디에도 알리지 않습니다. 한 시간 동안 저장해 두고, 서버가 답하지 않으면 503을 줍니다. 글이 약 4천 개를 넘으면 나눠야 합니다(`SITEMAP_MAX_API_CALLS`).
- **요금**: 무료 요금제는 코드 실행이 하루 10만 번까지입니다. 넘으면 그날은 글·게시판 주소를 직접 여는 요청이 429로 실패합니다. 첫 화면과 화면 안에서 이동하는 것은 영향이 없습니다. 방문이 그만큼 늘면 유료 요금제로 바꾸거나 `run_worker_first`를 줄입니다.

서버가 켜진 뒤 확인할 것:

- [ ] 글 주소를 카카오톡 "나와의 채팅"에 보내면 제목과 이미지가 나온다. 예전 모습이 나오면 [카카오 공유 디버거](https://developers.kakao.com/tool/debugger/sharing)에서 캐시를 지웁니다.
- [ ] `curl -sI https://terselog.com/posts/1 | grep -i x-robots-tag`에 `noindex`가 나온다

## 홈 화면에 추가 (앱처럼 열기)

휴대폰 홈 화면에 추가하면 주소창 없이 앱처럼 열리고, 여는 동안 어두운 바탕에 로고가 나옵니다.

1. 아이폰 사파리로 `https://terselog.com`을 엽니다.
2. **공유** 버튼 → **홈 화면에 추가** → **추가**를 누릅니다. **웹 앱으로 열기**가 보이면 켜 둡니다.
3. 홈 화면의 TerseLog를 눌러 엽니다.

- **처음 한 번은 다시 로그인해야 할 수 있습니다.** 아이폰은 홈 화면 앱과 사파리의 로그인을 따로 저장합니다.
- **아이콘이나 시작 화면을 바꾼 뒤에는** 홈 화면에서 지우고 다시 추가해야 바뀐 것이 확실히 보입니다.
- **시작 화면은 화면 크기가 정확히 맞는 그림만 나옵니다.** 맞는 그림이 없는 기종(아이패드, 접는 아이폰의 안쪽 화면, 가로로 든 경우)은 로고 없이 열립니다. 새 크기의 아이폰이 나오면 `public/splash/`에 그 픽셀 크기의 PNG를 넣고 `index.html`에 한 줄을 더합니다.
- 안드로이드는 `public/manifest.webmanifest`의 아이콘과 배경색으로 시작 화면을 스스로 만듭니다.
- **인터넷이 없으면 열리지 않습니다.** 화면을 기기에 저장해 두는 기능(서비스 워커)과 푸시 알림은 넣지 않았습니다.

## 새 버전과 되돌리기

- **새 버전**: `main`에 머지하면 저절로 배포됩니다.
- **되돌리기**: 프로젝트 → **Deployments**에서 되돌릴 버전 오른쪽의 점 세 개 메뉴 → **Rollback**. 다음에 `main`에 머지하면 다시 최신 코드가 배포되니, 문제를 고치거나 되돌린 코드를 머지하세요.

## 설정 파일

| 파일 | 하는 일 |
|---|---|
| `wrangler.jsonc` | Cloudflare 배포 설정. 프로젝트 이름, 올릴 폴더(`dist`), 주소를 직접 열었을 때의 동작, 코드를 거칠 주소 |
| `worker/` | 공유 미리보기 정보와 사이트맵을 만드는 코드(위 "공유 미리보기와 검색") |
| `public/robots.txt` | 검색 로봇이 `noindex`를 읽을 수 있게 아무 주소도 막지 않는다 |
| `.env.production` | 운영 빌드가 쓸 API 주소. 브라우저에 공개되는 값만 둔다 |
| `public/_headers` | 검색에서 빼는 표시(`X-Robots-Tag`)와 보안 헤더. 허용한 곳 외의 스크립트·스타일·요청을 브라우저가 막는다 |
| `public/manifest.webmanifest` | 홈 화면에 추가했을 때의 앱 이름, 아이콘, 배경색, 주소창 없이 열기 |
| `public/icons/`, `public/splash/` | 홈 화면 아이콘(안드로이드)과 아이폰 크기별 시작 화면. 아이폰 아이콘은 `public/apple-touch-icon.png` |
| `public/theme.js` | 화면이 그려지기 전에 테마를 적용한다. 보안 헤더가 HTML 안의 스크립트를 막아서 파일로 뺐다 |
| `.node-version` | Cloudflare 빌드의 Node 버전(CI와 같은 22) |

- **API 주소를 바꾸면** `.env.production`, `public/_headers`의 `connect-src`, `wrangler.jsonc`의 `API_BASE_URL`을 함께 고칩니다. 어긋나면 `npm test`가 실패합니다.
- **외부 글꼴·스크립트·분석 도구를 추가하면** `public/_headers`에도 그 주소를 넣어야 합니다. 안 넣으면 브라우저가 조용히 막습니다(개발자 도구 Console에 `Content Security Policy`로 표시). Cloudflare의 Web Analytics나 Rocket Loader처럼 화면에 스크립트를 끼워 넣는 기능도 마찬가지입니다. `npm run dev`에는 이 헤더가 없으니 배포와 같은 상태는 `npm run build` 뒤 `npx wrangler dev`로 봅니다.
- **`/posts/1` 같은 주소를 직접 열 때**는 `wrangler.jsonc`의 `not_found_handling`이 `index.html`을 주게 합니다. 이 줄을 지우면 첫 화면 말고는 모두 404가 됩니다.
- **Cloudflare Pages가 아니라 Workers를 쓰는 이유**: Cloudflare가 새 프로젝트에는 Workers를 권하고, 대시보드의 **Create application**에서도 Pages가 보이지 않았습니다(2026년 12월). 정적 파일 요청에는 요금이 없고, 코드를 거치는 주소만 위의 하루 한도에 듭니다.
