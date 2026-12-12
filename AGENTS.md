# Singlepage Workspace Rules

이 저장소는 외부 의존성 없이 브라우저에서 단독 실행 가능한 업무 보조용 단일 HTML 도구 모음입니다.

## 1. 단일 HTML & 무의존성 원칙 (필수)

- **외부 리소스 금지**: HTML 파일 내에 외부 CSS, JS, CDN, 웹폰트(Google Fonts 등), 외부 이미지, 원격 API 호출을 포함하지 않습니다.
  - 금지 예: `<script src="http...">`, `<link href="http...">`, `@import url("http...")`, 외부 `fetch(...)`
  - 허용 예외: 표준 XML 네임스페이스 선언 (`http://www.w3.org/2000/svg`, `http://www.w3.org/1999/xlink`, `http://www.w3.org/1998/Math/MathML`)
- **최소 적재 원칙**: 외부 라이브러리를 통째로 복사·번들하지 않습니다. 필요한 기능만 바닐라 JS/CSS/인라인 SVG로 직접 구현하거나, 불가피하게 오픈소스 알고리즘 일부를 발췌할 경우 꼭 필요한 코드만 최소한으로 적재하고 출처와 라이선스를 주석으로 명시합니다.
- **오프라인 단독 실행**: 모든 HTML 도구는 별도 서버나 빌드 과정 없이 로컬 파일(`file://`)로 직접 열어도 정상 동작해야 합니다.

## 2. 아이콘 전략 (Google Material Icons 인라인 SVG)

- **필요 아이콘만 발췌**: 이모지·외부 아이콘 폰트(Google Fonts CDN 등)·웹폰트 Base64 통째 임베딩 대신 **Google Material Icons / Material Symbols**에서 실제로 사용하는 아이콘의 SVG `<path>`만 선별해 HTML 내부에 포함합니다.
- **SVG Sprite 재사용 방식**:
  - HTML 내에 숨김 `<svg xmlns="http://www.w3.org/2000/svg" style="display:none">` 블록을 두고 필요한 아이콘만 `<symbol id="ic-<name>" viewBox="...">`로 등록합니다.
  - UI에서는 `<svg class="icon" aria-hidden="true"><use href="#ic-<name>"/></svg>` 형태로 호출하고, `fill: currentColor`를 적용해 버튼 상태(`hover`, `disabled`, `active`, `danger`)와 색상이 자동 연동되도록 합니다.
  - 아이콘 단독 버튼에는 반드시 `title` 및 `aria-label` 속성을 부여해 직관성과 접근성을 보장합니다.
- **출처 및 라이선스 주석**: SVG Sprite 상단에 `<!-- Google Material Icons / Symbols (Apache-2.0) -->` 주석을 명시합니다.

## 3. 폴더 및 파일 표준 구조

각 도구는 워크스페이스 루트에 `<번호>_<이름>/` 형식의 폴더로 관리합니다.

```text
<N>_<name>/
├── <N>_<name>.html        # 메인 단일 HTML 파일 (개발·유지보수용)
├── <N>_<name>.min.html    # 최대 압축 배포본 (스크립트 자동 생성)
├── info.json              # 버전(SemVer) 및 메타 정보
├── todo.md                # 할 일 및 요구사항 목록
└── history/
    └── <major.minor.patch>.md  # 버전별 작업 이력
```

### 배포용 압축본(`.min.html`) 자동 생성 규칙 (토큰 절감)

- `<N>_<name>.html`을 신규 생성하거나 수정 완료한 뒤에는 반드시 동일한 폴더에 `<N>_<name>.min.html`을 함께 생성·동기화합니다.
- **직접 수동 작성 금지**: 토큰 소모와 구문 오류를 막기 위해 에이전트가 `.min.html` 내용을 직접 작성하지 않고, 워크스페이스 공용 스크립트(`.agents/scripts/minify_html.mjs`)를 실행하여 생성합니다.
  ```bash
  node .agents/scripts/minify_html.mjs <N>_<name>/<N>_<name>.html
  # 또는 전체 프로젝트 최신화
  node .agents/scripts/minify_html.mjs --all --if-stale
  ```
- 스크립트는 외부 의존성 검사, `esbuild` AST 압축(오프라인 시 내장 fallback), `node --check` 구문 검증, DOM/SVG ID 일치 검증을 자동으로 수행합니다.
- `.agents/scripts/`는 개발 보조 빌드 도구이며, 생성 결과물(`.html`, `.min.html`)은 모두 외부 의존성 없이 `file://` 단독 실행을 유지해야 합니다.

### `info.json` 기본 형식

```json
{
  "name": "3_flowchart",
  "version": "0.1.0",
  "updatedAt": "2026-12-12"
}
```

- 버전은 SemVer(`major.minor.patch`) 형식을 따르며, 신규 폴더 최초 배포 버전은 `0.1.0`으로 시작합니다.

## 4. 워크스페이스 스킬

- **`todo` 스킬** (`.agents/skills/todo/SKILL.md`): `todo` 또는 `todo <번호>` 요청 시 대상 폴더의 `todo.md`를 분석·검토하고 작업 계획을 보고합니다.
- **`push` 스킬** (`.agents/skills/push/SKILL.md`): `push` 또는 `push <번호> [major|minor|patch]` 요청 시 외부 의존성 점검, `info.json` 버전 상승, `history/<버전>.md` 기록, 해당 폴더 `todo.md` 초기화 후 커밋 및 푸시를 수행합니다.
