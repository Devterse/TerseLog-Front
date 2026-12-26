# 화면 배포하기 (Cloudflare Pages)

`https://blog.terselog.com`에 이 저장소의 화면을 올리는 안내서입니다. 서버(`api.terselog.com`)까지 포함한 전체 순서는 백엔드 저장소의 [처음 배포하기](https://github.com/Devterse/TerseLog/blob/main/docs/deploy.md)에 있고, 이 문서는 그중 8단계입니다. 서버보다 먼저 올려도 되지만, 서버가 켜지기 전에는 글 목록이 나오지 않습니다.

## 1. 프로젝트 만들기

1. Cloudflare → **Workers & Pages** → **Create application**
2. 화면 맨 아래의 **Get started**(또는 **Continue to Pages**) → **Import an existing Git repository**
   - 위쪽의 Workers용 버튼이 아닙니다. Cloudflare는 새 프로젝트에 Workers를 권하지만, 이 저장소의 설정은 Pages에 맞춰져 있습니다.
3. **GitHub**를 연결하고 `TerseLog-Front` → **Begin setup**
4. 아래처럼 넣고 **Save and Deploy**

| 항목 | 값 |
|---|---|
| Project name | `terselog` (이미 있으면 다른 이름도 괜찮습니다) |
| Production branch | `main` |
| Build command | `npm run build` |
| Build output directory | `dist` |
| Root directory | 비워 둠 |
| Environment variables | 비워 둠 |

환경변수를 넣을 필요가 없는 이유는 API 주소가 저장소의 `.env.production`에, Node 버전이 `.node-version`에 이미 있기 때문입니다.

## 2. 주소 연결하기

1. 만든 프로젝트 → **Custom domains** → **Set up a custom domain**
2. `blog.terselog.com`을 넣고 **Continue** → 확인

DNS 기록은 Cloudflare가 자동으로 만듭니다. DNS 화면에서 손으로 먼저 만들면 522 오류가 납니다.

## 3. 확인하기

- [ ] `https://blog.terselog.com`이 열린다
- [ ] `https://blog.terselog.com/login`을 주소창에 직접 넣어도 열린다
- [ ] 로그인한 뒤 새로고침해도 로그인이 유지된다(서버가 켜진 뒤)

**[Mac]** 터미널에서 보안 헤더가 붙었는지 봅니다. 한 줄이 나오면 됩니다.

```bash
curl -sI https://blog.terselog.com | grep -i content-security-policy
```

`terselog.pages.dev` 같은 시험용 주소에서는 화면만 보이고 글 목록과 로그인은 안 됩니다. 서버가 `blog.terselog.com`에서 온 요청만 받기 때문이며 정상입니다.

## 사람들에게 알리기 전에

`src/legal/operator.ts`의 빈칸 세 개(운영자 이름, 연락 이메일, 시행일)를 채웁니다. 이용약관과 개인정보 처리방침에 들어가는 값이고, 비어 있으면 두 문서 위에 "초안" 안내가 뜹니다. 화면과 공개 저장소에 그대로 보이니 공개해도 되는 이메일을 쓰세요.

- [ ] `https://blog.terselog.com/terms`와 `/privacy`에 "초안" 안내가 없다
- [ ] 적은 이메일로 보낸 메일이 실제로 온다

## 새 버전과 되돌리기

- **새 버전**: `main`에 머지하면 저절로 배포됩니다.
- **되돌리기**: 프로젝트 → **Deployments** → **All deployments**에서 되돌릴 배포의 점 세 개 메뉴 → **Rollback to this deployment**

## 설정 파일

| 파일 | 하는 일 |
|---|---|
| `.env.production` | 운영 빌드가 쓸 API 주소. 브라우저에 공개되는 값만 둔다 |
| `public/_headers` | 보안 헤더. 허용한 곳 외의 스크립트·스타일·요청을 브라우저가 막는다 |
| `public/theme.js` | 화면이 그려지기 전에 테마를 적용한다. 보안 헤더가 HTML 안의 스크립트를 막아서 파일로 뺐다 |
| `.node-version` | Pages 빌드의 Node 버전(CI와 같은 22) |

- **API 주소를 바꾸면** `.env.production`과 `public/_headers`의 `connect-src`를 함께 고칩니다. 어긋나면 `npm test`가 실패합니다.
- **외부 글꼴·스크립트·분석 도구를 추가하면** `public/_headers`에도 그 주소를 넣어야 합니다. 안 넣으면 브라우저가 조용히 막습니다(개발자 도구 Console에 `Content Security Policy`로 표시). Cloudflare의 Web Analytics나 Rocket Loader처럼 화면에 스크립트를 끼워 넣는 기능도 마찬가지입니다. `npm run dev`에는 이 헤더가 없으니 배포와 같은 상태는 `npm run build` 뒤 `npx wrangler pages dev dist`로 봅니다.
- **`/posts/1` 같은 주소를 직접 열 때**를 위한 설정은 따로 없습니다. Pages는 `404.html`이 없으면 모든 주소에 `index.html`을 줍니다. 그래서 **`404.html`을 만들면 안 됩니다.**
