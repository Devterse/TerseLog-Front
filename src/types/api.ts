export type Role = 'USER' | 'ADMIN'
export type BoardWritePermission = 'USER' | 'ADMIN'
export type PostSearchType = 'TITLE' | 'CONTENT'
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
  username: string
  password: string
}

export interface AuthResponse {
  accessToken: string
}

export interface PasswordChangeRequest {
  currentPassword: string
  newPassword: string
}

export interface AccountChangeRequest {
  currentPassword: string
  username: string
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
  username: string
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
  username: string
  email: string
  nickname: string
  roles: Role[]
  emailVerified: boolean
}

// Board
export interface BoardResponse {
  id: number
  name: string
  description: string
  writePermission: BoardWritePermission
}

export interface BoardCreateRequest {
  name: string
  description: string
  writePermission?: BoardWritePermission
}

export interface BoardEditRequest {
  name: string
  description: string
  writePermission: BoardWritePermission
}

// Post
export interface PostSearchParams extends PagingParams {
  searchType?: PostSearchType
  keyValue?: string
  sortType?: PostSortType
}

export interface PostSummaryResponse {
  id: number
  title: string
  preview: string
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
  viewCnt: number
  commentCnt: number
  board: BoardResponse
  user: AuthorResponse
  createAt: string
  updateAt: string
}

export interface PostCreateRequest {
  title: string
  content: string
}

export interface PostEditRequest {
  boardId: number
  title: string
  content: string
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
