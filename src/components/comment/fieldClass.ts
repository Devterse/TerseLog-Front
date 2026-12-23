// 댓글 입력칸(새 댓글 상자, 답글·수정 textarea)의 공통 모양.
// 포커스 링은 focus-within이라 감싼 상자(CommentComposer)에 붙여도, textarea 자체(CommentForm)에 붙여도 같다.
export const COMMENT_FIELD_CLASS =
  'rounded-xl border border-line-strong bg-surface transition-[border-color,box-shadow] focus-within:border-accent/55 focus-within:ring-3 focus-within:ring-accent/15'

// 댓글 textarea 글자·placeholder(테두리 없음)
export const COMMENT_TEXT_CLASS = 'text-fg placeholder:text-subtle outline-none'
