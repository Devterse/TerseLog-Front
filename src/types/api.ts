export type Role = 'USER' | 'ADMIN'
export type BoardWritePermission = 'USER' | 'ADMIN'
// 메뉴에서 게시판 이름 앞에 보이는 아이콘. 그림은 components/board/boardIcons.ts
export type BoardIcon =
  | 'FOLDER' | 'PENCIL' | 'CODE' | 'BOOK' | 'SUN' | 'MEGAPHONE'
  | 'PLANE' | 'DUMBBELL' | 'CAMERA' | 'MUSIC' | 'FILM' | 'FOOD'
  | 'COFFEE' | 'HEART' | 'STAR' | 'LEAF' | 'PAW' | 'GAME'
  | 'PALETTE' | 'LIGHTBULB' | 'WALLET' | 'SCHOOL' | 'WORK' | 'HOME'
  | 'PEOPLE' | 'CHAT' | 'PLACE' | 'BIKE' | 'TROPHY' | 'GIFT'
export type PostSearchType = 'TITLE' | 'CONTENT'
// 글을 볼 수 있는 사람. PRIVATE은 작성자만(관리자도 볼 수 없다)
export type PostVisibility = 'PUBLIC' | 'PRIVATE'
export type PostSortType = 'RECENT' | 'COMMENT' | 'HITS'

export interface ResponseDto<T> {
  success: boolean
  status: number
  code: string
  message: string
  data: T
  // 요청 추적 ID. 서버 로그에서 이 요청을 찾는 번호(응답 헤더 X-Trace-Id와 같은 값)
  traceId: string | null
}

export interface ValidationError {
  field: string
  message: string
}

export interface PageResponse<T> {
  content: T[]
  page: number
  size: number
  totalElements: number
  totalPages: number
  first: boolean
  last: boolean
}

export interface PagingParams {
  page?: number
  size?: number
}

// Auth
export interface LoginRequest {
  email: string
  password: string
}

export interface AuthResponse {
  accessToken: string
}

export type OAuthProvider = 'GOOGLE' | 'GITHUB'

export interface OAuthStartResponse {
  authorizationUrl: string
}

// 돌아온 주소의 code와 state. 로그인과 탈퇴 확인이 함께 쓴다
export interface OAuthLoginRequest {
  code: string
  state: string
}

// 로그인됐으면 accessToken만, 처음 온 사람이면 signupToken과 email만 있다
export interface OAuthLoginResponse {
  accessToken: string | null
  signupToken: string | null
  email: string | null
}

export interface OAuthSignupRequest {
  signupToken: string
  nickname: string
}

export interface PasswordChangeRequest {
  currentPassword: string
  newPassword: string
}

export interface AccountChangeRequest {
  currentPassword: string
  email: string
}

export interface UserWithdrawRequest {
  currentPassword: string
}

export interface EmailVerificationRequest {
  email: string
}

export interface EmailVerificationConfirmRequest {
  token: string
}

export interface PasswordResetRequest {
  email: string
}

export interface PasswordResetConfirmRequest {
  token: string
  newPassword: string
}

// User
export interface UserJoinRequest {
  email: string
  nickname: string
  password: string
}

export interface UserEditRequest {
  nickname: string
}

export interface UserRoleUpdateRequest {
  role: Role
}

export interface AuthorResponse {
  id: number
  nickname: string
}

export interface UserResponse {
  id: number
  email: string
  nickname: string
  roles: Role[]
  emailVerified: boolean
  // 구글·GitHub로만 가입했으면 false. 비밀번호를 묻는 기능 대신 다른 방법을 보여준다
  hasPassword: boolean
}

// Board
export interface BoardResponse {
  id: number
  name: string
  description: string
  writePermission: BoardWritePermission
  icon: BoardIcon
}

export interface BoardCreateRequest {
  name: string
  description: string
  writePermission?: BoardWritePermission
  // 생략하면 FOLDER
  icon?: BoardIcon
}

export interface BoardEditRequest {
  name: string
  description: string
  writePermission: BoardWritePermission
  // 생략하면 지금 아이콘 그대로
  icon?: BoardIcon
}

// Post
// 모든 게시판의 글 목록. 늘 최근순이고 제목·내용을 함께 찾는다
export interface PostSearchAllParams extends PagingParams {
  keyValue?: string
}

export interface PostSearchParams extends PagingParams {
  searchType?: PostSearchType
  keyValue?: string
  sortType?: PostSortType
}

export interface PostSummaryResponse {
  id: number
  title: string
  preview: string
  visibility: PostVisibility
  viewCnt: number
  commentCnt: number
  board: BoardResponse
  user: AuthorResponse
  createAt: string
  updateAt: string
}

export interface PostResponse {
  id: number
  title: string
  content: string
  visibility: PostVisibility
  viewCnt: number
  commentCnt: number
  board: BoardResponse
  user: AuthorResponse
  createAt: string
  updateAt: string
}

export interface PostLinkResponse {
  id: number
  title: string
}

// 같은 게시판에서 바로 전에 쓴 글과 바로 뒤에 쓴 글. 없으면 null
export interface AdjacentPostsResponse {
  previous: PostLinkResponse | null
  next: PostLinkResponse | null
}

export interface PostCreateRequest {
  title: string
  content: string
  // 이어 쓰던 임시저장. 등록하면서 함께 지운다
  draftId?: number
  // 생략하면 PUBLIC
  visibility?: PostVisibility
}

export interface PostEditRequest {
  boardId: number
  title: string
  content: string
  // 생략하면 지금 값을 유지한다. 작성자만 바꿀 수 있다
  visibility?: PostVisibility
}

// 임시저장(쓰는 중인 새 글). boardId는 고르지 않았거나 그 게시판이 지워졌으면 null
export interface PostDraftSaveRequest {
  boardId: number | null
  title: string
  content: string
  visibility: PostVisibility
}

export interface PostDraftResponse {
  id: number
  title: string
  content: string
  boardId: number | null
  visibility: PostVisibility
  updateAt: string
}

export interface PostDraftSummaryResponse {
  id: number
  title: string
  preview: string
  boardId: number | null
  boardName: string | null
  updateAt: string
}

// Comment
export interface CommentResponse {
  id: number
  postId: number
  parentId: number | null
  content: string
  user: AuthorResponse | null
  deleted: boolean
  replyCount: number
  createAt: string
  updateAt: string
}

export interface CommentCreateRequest {
  content: string
  parentId?: number | null
}

export interface CommentEditRequest {
  content: string
}

// Image
export interface ImageResponse {
  url: string
}

// Schedule. 날짜(YYYY-MM-DD)와 시각(HH:mm)은 한국 시간이다
export type ScheduleRepeat = 'NONE' | 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'YEARLY'
// DAY_OF는 종일 일정만, TEN_MINUTES·ONE_HOUR는 시각이 있는 일정만 고를 수 있다
export type ReminderLead = 'DAY_OF' | 'TEN_MINUTES' | 'ONE_HOUR' | 'ONE_DAY'

// 반복 일정은 열리는 날마다 하나씩 오고 id가 같다
export interface ScheduleResponse {
  id: number
  title: string
  memo: string
  date: string
  // 처음 열리는 날. 수정할 때는 이 값을 date로 보낸다
  startDate: string
  // null이면 종일
  time: string | null
  repeat: ScheduleRepeat
  reminders: ReminderLead[]
}

export interface ScheduleSaveRequest {
  title: string
  memo: string
  date: string
  time: string | null
  repeat: ScheduleRepeat
  reminders: ReminderLead[]
}

export type AlertType = 'SCHEDULE'

// date·time은 알리는 일이 있는 날짜·시각(한국 시간). 날짜와 관계없는 알림이면 둘 다 null, time만 null이면 종일이다
export interface AlertResponse {
  id: number
  type: AlertType
  title: string
  content: string
  link: string
  date: string | null
  time: string | null
  read: boolean
  createAt: string
}

export interface AlertSetting {
  site: boolean
  email: boolean
}
