# Singlepage Workspace Rules

이 저장소는 외부 네트워크 의존성 없이 오프라인 브라우저(`file://`)에서 실행 가능한 업무 보조용 HTML 도구 모음입니다.

## 1. 외부 리소스 금지 & 오프라인 실행 원칙 (필수)

- **외부 리소스 금지**: HTML/CSS/JS/SVG 파일 내에 원격 CSS, JS, CDN, 웹폰트(Google Fonts 등), 외부 이미지, 원격 API 호출을 포함하지 않습니다.
  - 금지 예: `<script src="http...">`, `<script src="//...">`, `<link href="http...">`, `@import url("http...")`, 외부 `fetch(...)`
  - 허용 예외:
    - 워크스페이스 내부 로컬 상대 경로 참조 (예: `<link rel="stylesheet" href="../common/common.css">`, `<script src="../common/common.js"></script>`)
    - 표준 XML 네임스페이스 선언 (`http://www.w3.org/2000/svg`, `http://www.w3.org/1999/xlink`, `http://www.w3.org/1998/Math/MathML`)
- **최소 적재 원칙**: 외부 라이브러리를 통째로 복사·번들하지 않습니다. 필요한 기능만 바닐라 JS/CSS/SVG로 직접 구현하거나, 불가피하게 오픈소스 알고리즘 일부를 발췌할 경우 꼭 필요한 코드만 최소한으로 적재하고 출처와 라이선스를 주석으로 명시합니다.
- **오프라인 `file://` 실행 유지**: 모든 HTML 도구는 별도 서버 없이 로컬 파일(`file://`)로 직접 열어도 정상 동작해야 합니다.
  - `file://` CORS 차단을 피하기 위해 공용 스크립트는 `<script type="module">` 대신 일반 `<script>`(`window.SPCommon`)를 사용합니다.

## 2. 공용 자원(`common/`) 자동 승격 및 아이콘 단일 관리 원칙

모든 도구는 일관된 톤앤매너(Light/Dark 테마, 상단 그룹 툴바, 우측 Inspector, Toast 등)를 유지하기 위해 루트 `common/` 폴더의 공용 자원을 재사용합니다.

### SVG 아이콘 단일 관리 (`common/common.svg` SSOT, 필수)

- **단일 저장소 원칙**: 모든 UI용 SVG 아이콘은 **오직 `common/common.svg` 한 곳에서만 관리**합니다. 개별 앱 HTML(`<N>_<name>.html`) 내부에 인라인 `<svg><symbol id="ic-...">` 블록이나 중복 아이콘 `<path>`를 직접 작성하지 않습니다.
- **추가 절차**:
  1. 작업 중 아이콘이 필요하면 먼저 `common/common.svg`에 재사용 가능한 `<symbol id="ic-...">`가 있는지 확인합니다.
  2. 없을 때만 **Google Material Icons (`fonts.google.com/icons`, Apache-2.0)**에서 필요한 아이콘을 `<symbol id="ic-<name>" viewBox="0 0 24 24">` 형태로 `common/common.svg`에 추가합니다. (이모지·외부 아이콘 폰트 CDN·웹폰트 Base64 통째 임베딩 금지)
  3. `file://` 환경에서는 `<use href="../common/common.svg#..."/>`가 브라우저 CORS 정책에 의해 차단되므로, 수정 후 반드시 `node .agents/scripts/minify_html.mjs common`을 실행해 `common/common.js`(`SPCommon.injectIcons()`) 및 `common.min.js`에 자동 동기화합니다.
- **사용 규칙**: 각 HTML에서는 `<svg class="icon" aria-hidden="true"><use href="#ic-<name>"/></svg>` 형태로 호출하며(`fill: currentColor`), 아이콘 단독 버튼에는 반드시 `title` 및 `aria-label` 속성을 부여합니다.

### 공통 CSS / JS 자동 추가 원칙 (`common/common.css`, `common/common.js`)

- **자동 선반영 원칙**: 신규 앱 생성 또는 기능 추가·수정 시 **기존 앱과 중복되거나 향후 다른 도구에서도 공통으로 사용될 것이 예상되는 CSS·JS**는 개별 앱 내부에 복제하지 않고, **작업 시점에 자동으로 `common/common.css` 또는 `common/common.js`에 먼저 추가**한 뒤 앱에서 재사용합니다.
  - **`common/common.css` 승격 대상**: Light/Dark 테마 토큰, 상단 그룹 툴바(`.toolbar-section`), 버튼 상태(`.primary`, `.active-toggle`, `.danger`, `.confirming`), 카드·모달·탭·칩·배지·폼 입력(`.field`), 문서 헤더 카드(`#doc-header-card`)·줌 배지(`.zoom-badge`), 색상 팔레트(`.color-palette-wrap`·`.swatch`), 줄번호 거터, 우측 `#inspector`, `#toast`, 공통 반응형 규칙 등
  - **`common/common.js` (`window.SPCommon`) 승격 대상**: 도메인 비종속 범용 유틸(`$`, `escapeHtml`, `escapeXml`, `sanitizeFilename`, `iconSvg`, `injectIcons`, `showToast`, `copyText`, `downloadBlob`, `downloadText`, `exportSvgToPng`, `loadJson`, `saveJson`, `initTheme`, `bindInspectorToggle`, `bindConfirmReset`, `bindFileOpen`, `bindFileDrop`, `createLineGutter`, `PRESET_COLORS`, `parseHexRgb`, `derivePastelBg`, `deriveDarkTintBg`, `getContrastText`, `renderColorPalette`, `bindColorPalette` 등) 및 신규 공통 UI/파일/포맷 헬퍼
  - **앱 내부 유지 대상**: 특정 도메인 고유 알고리즘(예: ERD 파서, Diff 엔진, SQL 포맷터)이나 해당 앱 전용 특수 레이아웃·스타일
- **하위 호환 및 즉시 동기화**:
  - `common.css` / `common.js`를 확장할 때는 기존 앱(1~N)의 레이아웃·동작을 깨뜨리지 않도록 기본값을 보존하고 범용 선택자 충돌을 방지합니다.
  - `common/` 변경 후에는 반드시 `node .agents/scripts/minify_html.mjs common`으로 `common.min.css` / `common.min.js`를 갱신하며, 추후 `push` 시 `common/info.json` 버전 상승 및 `common/history/<버전>.md`에 자동 기록되도록 유지합니다.

### 메인 화면 우측 하단 버전·최종수정일 표시 원칙 (필수, 모든 앱 공통)

- **표시 위치 및 스타일**: 1~6번 및 앞으로 신규 생성되는 모든 HTML 앱은 메인 작업 화면 영역(`#canvas-container` / `#viewport` / `#editor-workspace` / `#stage`)의 **우측 하단 맨 바닥**에 `v<버전> · <YYYY-MM-DD>` 형식으로 버전과 최종수정일을 표시합니다.
  - 텍스트 색상은 회색 계열(`--meta-text`: 라이트 `#64748b`, 다크 `#94a3b8`)로 라이트·다크 테마 모두에서 선명하게 보이도록 유지합니다.
  - `.sp-app-meta`에 `pointer-events: none; user-select: none;`을 적용해 드래그·드롭, 선택 박스, 클릭, 스크롤 등 어떤 인터랙션에도 영향을 주지 않아야 합니다.
- **선언 및 자동 동기화**:
  - 각 앱 HTML의 파일명(`<N>_<name>.html`), `<title><N>_<name></title>`, `<meta name="application-name" content="<N>_<name>" />`, `info.json`의 `name`은 모두 **폴더명(`<N>_<name>`)과 동일하게 유지**합니다.
  - 각 앱 HTML `<head>`에는 `<meta name="sp-version" content="<버전>" />`과 `<meta name="sp-updated" content="<YYYY-MM-DD>" />`를 포함합니다.
  - `common/common.js`의 `SPCommon.injectAppMeta()`가 페이지 로드 시 해당 `<meta>`를 읽어 우측 하단에 자동 렌더링합니다.
  - `.agents/scripts/minify_html.mjs` 실행 및 `push` 시 폴더명과 `<폴더>/info.json`의 `name`·`version`·`updatedAt`이 원본 `.html` 및 `.min.html`의 `<title>`·`<meta>` 태그에 자동 동기화됩니다.

## 3. 폴더 및 파일 표준 구조

```text
singlepage/
├── index.html                 # 전체 앱 전환용 IDE Activity Rail + Keep-Alive 허브 (개발용, ./common/apps.js 자동 로드)
├── index.css                  # 허브 스타일시트 (개발용)
├── index.js                   # 허브 스크립트 (개발용)
├── index.min.html             # 허브 압축 HTML 배포본 (스크립트 자동 생성)
├── index.min.css              # 허브 압축 CSS 배포본 (스크립트 자동 생성)
├── index.min.js               # 허브 압축 JS 배포본 (스크립트 자동 생성)
├── common/
│   ├── common.svg             # Google Material Icons (Apache-2.0) 누적 원본 Sprite
│   ├── common.css             # 공통 CSS (개발용)
│   ├── common.min.css         # 공통 CSS 압축본 (스크립트 자동 생성)
│   ├── common.js              # 공통 JS + 동기화된 SVG Sprite 주입 (개발용)
│   ├── common.min.js          # 공통 JS 압축본 (스크립트 자동 생성)
│   ├── apps.js                # 전체 앱(<N>_<name>) 자동 등록 매니페스트 (스크립트 자동 생성)
│   ├── info.json              # 공용 자원 버전(SemVer) 및 메타 정보
│   └── history/
│       └── <major.minor.patch>.md  # 공용 자원 버전별 작업 이력
└── <N>_<name>/
    ├── <N>_<name>.html        # 메인 HTML 마크업 (개발·유지보수용, ../common/common.css·js 및 ./<N>_<name>.css·js 참조)
    ├── <N>_<name>.css         # 앱 전용 스타일시트 (개발·유지보수용)
    ├── <N>_<name>.js          # 앱 전용 스크립트 (개발·유지보수용)
    ├── <N>_<name>.min.html    # 압축 HTML 배포본 (스크립트 자동 생성, .min.css·.min.js 참조)
    ├── <N>_<name>.min.css     # 압축 CSS 배포본 (스크립트 자동 생성)
    ├── <N>_<name>.min.js      # 압축 JS 배포본 (스크립트 자동 생성)
    ├── info.json              # 버전(SemVer) 및 메타 정보 (선택: title, icon, color)
    ├── todo.md                # 할 일 및 요구사항 목록
    └── history/
        └── <major.minor.patch>.md  # 버전별 작업 이력
```

### 배포용 압축본(`.min.*`) 자동 생성 규칙 (토큰 절감)

- `common/` 자원(`common.svg`, `common.css`, `common.js`) 또는 `<N>_<name>/` 소스(`.html`, `.css`, `.js`)를 신규 생성·수정 완료한 뒤에는 반드시 공용 스크립트(`.agents/scripts/minify_html.mjs`)를 실행하여 모든 압축본(`.min.html`, `.min.css`, `.min.js`)을 생성·동기화합니다.
- **직접 수동 작성 금지**: 토큰 소모와 구문 오류를 막기 위해 에이전트가 `.min.html` / `.min.css` / `.min.js` 내용을 직접 작성하지 않습니다.
  ```bash
  # common/ SVG 동기화 및 common.min.css / common.min.js 생성
  node .agents/scripts/minify_html.mjs common
  # 특정 프로젝트 압축 (.min.html 내부 common 경로를 .min.css / .min.js로 자동 치환)
  node .agents/scripts/minify_html.mjs <N>_<name>/<N>_<name>.html
  # 전체 공용 자원 + 프로젝트 최신화
  node .agents/scripts/minify_html.mjs --all --if-stale
  ```
- 스크립트는 `common.svg -> common.js` 자동 동기화, `common/apps.js` 앱 매니페스트 자동 갱신(`index.html` 신규 앱 자동 추가), 원격 외부 의존성 검사(로컬 `../common/*` 허용), `esbuild` AST 압축(오프라인 시 내장 fallback), `node --check` 구문 검증, DOM/SVG ID 일치 검증을 자동으로 수행합니다.
- **원본 단일 검증 원칙 (중복 테스트 생략)**:
  - 기능·로직·VM 검증은 **원본 소스(`.html`, `.css`, `.js`) 기준으로 1회만 수행**합니다.
  - `.min.*` 파일은 `.agents/scripts/minify_html.mjs` 실행(생성 + 내장 `node --check` / ID 일치 / 외부 의존성 검증)으로 마무리하며, 에이전트가 `.min.*` 파일을 다시 읽거나 별도 VM·정규식 테스트를 중복 수행하지 않습니다.
  - 단, `minify_html.mjs` 자체를 수정했거나 전역 함수 노출·`<script>` 로딩 구조를 변경한 경우에만 예외적으로 `.min.*` 동작을 확인합니다.
- `.agents/scripts/`는 개발 보조 빌드 도구이며, 생성 결과물(`common/` + `<N>_<name>/`)은 모두 외부 네트워크 의존성 없이 `file://` 로컬 실행을 유지해야 합니다.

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
- **`push` 스킬** (`.agents/skills/push/SKILL.md`): `push`, `push common`, `push <번호> [major|minor|patch]` 요청 시 `common/`·`.min.*` 동기화, 외부 의존성 점검, `info.json` 버전 상승, `history/<버전>.md` 기록, 해당 폴더 `todo.md` 초기화 후 커밋 및 푸시를 수행합니다.
