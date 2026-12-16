---
name: push
description: >-
  Version, record history, commit, and push changes in the singlepage workspace.
  Use when the user enters "push", "push common", "push common [major|minor|patch]", "push <number>", "push <number> [major|minor|patch]",
  or asks to commit and push project folder or common/ changes with info.json version bumps
  and history markdown logs.
---

# Push & Versioning Skill (Low-Token CLI Flow)

`.agents/scripts/push_release.mjs`를 사용해 **단 2단계(`--plan` → `--apply`)**로 버전 상승, `.min.*`·`common/apps.js` 동기화, 외부 의존성 검증, `history/<버전>.md` 생성, `todo.md` 초기화, 범위별 커밋 및 `git push`를 일괄 수행합니다.

## 1. 대상 및 옵션 해석
- `push [bump]` → `--target all` (`common/` → 변경된 `<N>_*` 숫자순 → 남은 `root` 파일 순으로 개별 커밋)
- `push common [bump]` → `--target common` (`common/`만 격리 커밋)
- `push <번호> [bump]` → `--target <번호>` (`<번호>_*` 폴더만 격리 커밋)
- `[bump]` 생략 시: 신규 폴더(`isInitial: true`)는 `0.1.0`, 기존 폴더는 변경 성격에 따라 `major`(호환 깨짐·전면 개편) / `minor`(주요 기능 추가) / `patch`(수정·리팩토링, 기본값) 결정

## 2. 실행 절차 (2회 호출 원칙)

1. **범위·변경 요약 확인 (`--plan`)**:
   ```bash
   node .agents/scripts/push_release.mjs --plan <all|common|번호>
   ```
   - `groups`가 비어 있으면 변경사항 없음을 안내하고 종료합니다.
   - 지정 대상 외 staged 파일 충돌 에러가 발생하면 임의 unstage 하지 않고 보고 후 중단합니다.
2. **일괄 적용·커밋·푸시 (`--apply`)**:
   - `--plan` 결과와 대화 컨텍스트를 바탕으로 그룹별 `bump`·`summary`·`items`(간결한 1~4개 항목)만 담은 JSON을 `--spec`으로 전달해 1회 실행합니다. (공통 변경이 여러 폴더에 걸쳐 있으면 `"default"` 키 활용)
   ```bash
   node .agents/scripts/push_release.mjs --apply --target <대상> [--bump <타입>] --spec '<JSON>'
   ```
   - 스크립트가 자동으로 `info.json` 갱신 → `minify_html.mjs --if-stale`(`.min.*`·`common/apps.js`·`<meta>` 동기화) → 외부 의존성 검사 → `history/<버전>.md` 생성 → `todo.md` 초기화 → 그룹별 커밋 → `git push`를 수행합니다.
   - 외부 의존성 위반이나 `git push` 충돌 시 강제 푸시(`--force`) 없이 즉시 중단하고 원인을 보고합니다.

## 3. 완료 보고
- 그룹별 버전 변경(`이전 -> 신규`), 생성된 `history/<버전>.md` 링크 및 `todo.md` 초기화 여부, 커밋 해시·메시지, `git push` 결과를 표로 간결하게 보고합니다.
