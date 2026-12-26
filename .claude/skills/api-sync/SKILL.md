---
name: api-sync
description: 백엔드(TerseLog) API 변경을 프론트에 반영한다(contract-checker → developer → reviewer ∥ qa). 사용자가 /api-sync로 호출할 때 사용.
argument-hint: "[도메인(auth|user|board|post|comment|image) 또는 백엔드 커밋 범위(예: HEAD~3..HEAD)]"
disable-model-invocation: true
---

# 백엔드 API 동기화

범위: $ARGUMENTS (비었으면 전체)

메인 세션은 진행만 맡고 코드를 직접 수정하지 않는다.

## 1. 대조: `contract-checker`
- 범위를 그대로 넘긴다. 커밋 범위가 아니면 `git -C <백엔드> log --oneline -10`(`<백엔드>`는 `CLAUDE.md` "백엔드 위치"에서 찾은 경로)을 함께 넘겨 최근 변경을 참고하게 한다.
- 결과가 "불일치 0건"이면 사용자에게 보고하고 끝낸다.
- "백엔드 쪽 문제로 보이는 것"은 프론트에서 고치지 않고 사용자에게 보고한다.
- "깨짐"·"잠재 위험"을 고칠 대상으로, "정보"(새 엔드포인트 등)는 사용자에게 반영 여부를 묻는다(새 화면이 필요하면 `/team-flow`로 넘긴다).

## 2. 수정: `developer`
- 전달: contract-checker의 불일치 표와 developer용 수정 목록 원문, 사용자가 고른 반영 범위.

## 3. 검증: `reviewer` ∥ `qa` (한 메시지에서 병렬)
- 양식은 `.claude/skills/team-flow/SKILL.md` "넘겨주기 양식". reviewer에게 "API 계약 대조를 중점으로"를 [이번 작업만의 주의]에 적는다.
- 고친 뒤 `contract-checker`를 같은 범위로 한 번 더 돌려 불일치 0건을 확인한다(수정 반복은 최대 2회).

## 4. 최종 보고
- 반영한 백엔드 변경, 변경 파일, 남은 불일치(백엔드 쪽 문제 포함), 검증 결과
