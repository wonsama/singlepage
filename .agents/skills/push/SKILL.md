---
name: push
description: >-
  Version, record history, commit, and push changes in the singlepage workspace.
  Use when the user enters "push", "push common", "push common [major|minor|patch]", "push <number>", "push <number> [major|minor|patch]",
  or asks to commit and push project folder or common/ changes with info.json version bumps
  and history markdown logs.
---

# Push & Versioning Skill

작업 내역을 분석하여 공용 자원·`.min.*` 동기화 → 외부 의존성 검증 → `info.json` 버전 상승 → `history/<버전>.md` 이력 생성 → `todo.md` 초기화 → 범위별 커밋 → 원격 푸시를 수행합니다.

## 1. 대상 범위 파악

`git status --porcelain -uall`로 변경 및 untracked 파일을 확인합니다.

- **특정 번호 지정 (`push <번호> [major|minor|patch]`, 예: `push 3`, `push 3 minor`)**:
  - 루트에서 `<번호>_*` 폴더를 찾습니다. (0건이거나 2건 이상이면 목록 안내 후 중단)
  - 해당 폴더 내부에 변경사항(수정/추가/삭제/untracked)이 없으면 안내 후 중단합니다.
  - **격리 원칙**: 지정한 `<번호>_*` 폴더 외의 다른 폴더·루트 파일 변경사항은 절대 함께 커밋하지 않습니다.
  - 이미 git index에 대상 폴더 외 파일이 staged 되어 있는 경우(`git diff --cached --name-only`), 의도치 않은 커밋을 막기 위해 사용자에게 알리고 중단합니다.
- **공용 폴더 지정 (`push common [major|minor|patch]`)**:
  - `common/` 폴더의 변경사항만 대상으로 처리합니다.
  - 프로젝트 폴더와 동일하게 `common/info.json` 버전 상승 및 `common/history/<새 버전>.md` 이력 생성을 수행합니다. (`common/todo.md`가 존재할 때만 초기화)
- **번호 미지정 (`push [major|minor|patch]`)**:
  - `common/` 폴더에 변경사항이 있으면 공용 그룹으로 수집하여 동일하게 버전 상승(`common/info.json`) 및 `common/history/<새 버전>.md` 기록을 수행합니다.
  - 변경사항이 존재하는 모든 `^[0-9]+_` 프로젝트 폴더를 숫자 오름차순으로 수집합니다.
  - 그 외 루트/공통 설정 파일(예: `AGENTS.md`, `.agents/`, `README.md`, `.gitignore`)에 변경사항이 있으면 별도 루트 그룹으로 분류합니다.
  - 전체적으로 변경사항이 없으면 안내 후 중단합니다.

## 2. 푸시 전 `.min.*` 동기화 및 외부 의존성 검증

1. **`common/` 동기화 및 압축 (`common/`이 대상에 포함된 경우)**:
   - `node .agents/scripts/minify_html.mjs --if-stale common`을 실행해 `common.svg -> common.js` 동기화 및 `common.min.css` / `common.min.js` 최신화를 수행합니다.
2. **프로젝트 `.min.*` 자동 동기화 (대상 프로젝트 폴더별)**:
   - 대상 폴더에 `<폴더>.html`(+ 동반 `<폴더>.css`, `<폴더>.js`)이 존재할 때 `.min.html`·`.min.css`·`.min.js`가 없거나 원본보다 오래된 경우 공용 스크립트를 실행해 최신화합니다:
     `node .agents/scripts/minify_html.mjs --if-stale <폴더>`
3. **외부 의존성 검증**:
   - 대상 `common/*` 및 대상 폴더 내 모든 `*.html`·`*.css`·`*.js`(`*.min.*` 포함) 파일에 금지된 원격 외부 참조가 없는지 검사합니다.
   - 검사 대상: 원격 `<script[^>]+src=["'](https?:|//)`, 원격 `<link[^>]+href=["'](https?:|//)`, 원격 `@import`, 일반 `https?://`
   - 허용 예외:
     - 로컬 상대 경로 (`../common/common.css`, `../common/common.min.css`, `../common/common.js`, `../common/common.min.js` 등)
     - 표준 XML 네임스페이스 (`http://www.w3.org/2000/svg`, `http://www.w3.org/1999/xlink`, `http://www.w3.org/1998/Math/MathML`)
   - 위반 항목이 발견되면 **작업을 중단**하고 파일과 라인 번호를 사용자에게 보고합니다.

## 3. 버전 결정 및 `info.json` 업데이트 (대상 `common/` 및 프로젝트 폴더별)

해당 폴더의 `git diff` 및 신규 파일 내용을 분석해 새 버전을 결정합니다.

1. **`<폴더>/info.json`이 없는 경우 (신규 폴더 최초 push)**:
   - 시작 버전은 `0.1.0`으로 설정합니다. (사용자가 명시적으로 다른 타입을 지정하지 않은 한 `0.1.0`)
2. **`<폴더>/info.json`이 있는 경우 (`X.Y.Z` 파싱)**:
   - 사용자가 `major` / `minor` / `patch`를 직접 지정했으면 해당 규칙으로 상승합니다.
   - 직접 지정하지 않았으면 변경 내용을 기준으로 자동 판별합니다:
     - **`major` (`(X+1).0.0`)**: 데이터 포맷 호환성 깨짐, 전면 재설계 등 대규모 구조 변경
     - **`minor` (`X.(Y+1).0`)**: 새로운 사용자 기능 추가 또는 주요 기능 확장
     - **`patch` (`X.Y.(Z+1)`)**: 버그 수정, UI/스타일 미세 조정, 리팩토링, 문서/todo 수정 (기본값)
3. **`<폴더>/info.json` 생성 또는 갱신**:
   - 기존 사용자 필드가 있다면 보존하고 `name`, `version`, `updatedAt`(오늘 날짜 `YYYY-MM-DD`)을 업데이트합니다.
   - 프로젝트 폴더(`<N>_<name>/`)의 `info.json`을 갱신한 직후 `node .agents/scripts/minify_html.mjs <폴더>/<폴더>.html`을 실행해 새 `version`·`updatedAt`이 `<meta name="sp-version">`·`<meta name="sp-updated">`로 `.html` 및 `.min.html`에 자동 동기화되도록 반영합니다.

```json
{
  "name": "<폴더명>",
  "version": "<새 버전>",
  "updatedAt": "YYYY-MM-DD"
}
```

## 4. 히스토리 파일 생성 (`history/<버전>.md`) 및 `todo.md` 초기화

커밋에 버전 이력과 초기화된 `todo.md`가 함께 포함되도록 **커밋 직전**에 아래 순서로 처리합니다.

1. **`<폴더>/history/<새 버전>.md` 생성** (예: `common/history/0.1.0.md`, `3_flowchart/history/0.1.0.md`, `history/` 폴더가 없으면 생성):
   - `<폴더>/todo.md`에 기록되어 있던 작업 내용이 있다면 초기화하기 전에 먼저 읽어 히스토리의 작업 내역에 반영합니다.

권장 작성 양식:

```markdown
# <폴더명> v<새 버전>

- 일자: YYYY-MM-DD
- 버전 변경: <이전 버전 또는 initial> -> <새 버전> (<initial|major|minor|patch>)

## 작업 내역
- (변경 사항을 항목별로 간결하게 요약)

## 변경 파일
- `<파일 경로>`
```

2. **`<폴더>/todo.md` 초기화**:
   - 작업이 수행되어 푸시 대상이 된 프로젝트 폴더의 `<폴더>/todo.md` 내용을 비워 빈 파일로 초기화합니다. (`todo.md`가 없으면 빈 파일로 생성. 단 `common/`은 `common/todo.md`가 존재하는 경우에만 초기화)
   - 이 변경사항도 다음 단계의 `git add <폴더>/`에 함께 포함되어 커밋·푸시되므로 푸시 후 워킹 트리가 깨끗하게 유지됩니다.

## 5. 커밋 및 푸시

1. **`common/` 공용 폴더 커밋 (`common/` 변경이 대상에 포함된 경우)**:
   - `git add common/` 실행 후 커밋을 생성합니다.
   - 커밋 메시지 형식: `[common] v<새 버전> - <핵심 변경 요약>`
2. **프로젝트 폴더별 개별 커밋**:
   - 각 대상 폴더에 대해 `git add <폴더>/` 실행 후 개별 커밋을 생성합니다.
   - 커밋 메시지 형식: `[<폴더명>] v<새 버전> - <핵심 변경 요약>`
3. **루트/공통 설정 파일 별도 커밋 (`push` 단독 실행 시 해당 파일 변경이 있을 때만)**:
   - 남은 루트/공통 설정 파일(`AGENTS.md`, `.agents/` 등)을 스테이징하여 별도 커밋을 생성합니다.
   - 커밋 메시지 형식: `[root] <핵심 변경 요약>`
4. **원격 푸시**:
   - `git push`를 실행합니다. (`--force`, `--force-with-lease`는 절대 사용하지 않습니다.)
   - 원격 브랜치가 앞서 있거나 인증/권한 오류가 발생하면 강제 조치하지 않고 오류 내용과 해결 방법을 보고합니다.

## 6. 완료 보고

작업 완료 후 아래 내용을 요약해 보고합니다.
- 처리된 `common/` 및 프로젝트 폴더별 버전 변경 내역 (`이전 -> 신규`)
- 생성된 `history/<버전>.md` 파일 링크 및 `todo.md` 초기화 여부
- 생성된 커밋 해시 및 커밋 메시지 목록
- `git push` 결과
