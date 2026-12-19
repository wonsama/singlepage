# singlepage

외부 네트워크 의존성(CDN, 웹폰트, 원격 API 등) 없이 로컬 브라우저(`file://`)에서 바로 실행할 수 있는 업무 보조용 웹 도구 모음입니다.  
루트 `index.html` 허브의 좌측 Activity Rail과 멀티 탭을 통해 7개 앱을 전환하거나, 각 앱의 `.html` / `.min.html` 파일을 단독으로 열어 사용할 수 있습니다.

> **라이선스 안내:** 본 저장소는 [PolyForm Noncommercial License 1.0.0](./LICENSE)으로 배포됩니다. 개인 학습·연구·비영리 목적은 허용되나, 영리 법인(기업)의 사내 업무 목적 사용 등 상업적 이용에는 별도의 상용 라이선스가 필요합니다. (자세한 내용은 하단 License 섹션 참고)

---

## 앱 목록

버전 및 최종 수정일은 `common/apps.js` / 각 폴더 `info.json` 기준입니다.

| # | 폴더 / 앱 | 이름 | 버전 | 최종 수정일 | 주요 기능 |
| :-: | :--- | :--- | :-: | :-: | :--- |
| 1 | [`1_erd`](./1_erd/1_erd.html) ([min](./1_erd/1_erd.min.html)) | ERD 데이터 모델 | `v0.4.0` | `2026-12-19` | Oracle 9i SQL 생성·Orange 결과 붙여넣기, PK/FK/Custom 연결(곡선·직교선), 멀티 선택·영역 박스, 멀티 시트(이동·복사), Undo/Redo, JSON/SVG/PNG 저장 |
| 2 | [`2_textchanger`](./2_textchanger/2_textchanger.html) ([min](./2_textchanger/2_textchanger.min.html)) | 텍스트 변환 유틸 | `v0.3.0` | `2026-12-19` | 대소문자·공백·중복·정렬·접두/접미사(AFFIX)·JSON/인코딩 변환, 좌/우 접이식 사이드 메뉴, 결과 복사, 줄번호 거터 |
| 3 | [`3_flowchart`](./3_flowchart/3_flowchart.html) ([min](./3_flowchart/3_flowchart.min.html)) | 업무 플로우차트 | `v0.5.0` | `2026-12-19` | 시작/종료·처리·의사결정·입출력·서브루틴·영역 박스, 8종 정렬·분배, 직교선/곡선 라우팅, 멀티 시트(이동·복사), Undo/Redo, JSON/SVG/PNG 저장 |
| 4 | [`4_mindmap`](./4_mindmap/4_mindmap.html) ([min](./4_mindmap/4_mindmap.min.html)) | 업무 기획 마인드맵 | `v0.4.0` | `2026-12-19` | 양방향/좌/우 자동 트리 배치, 접기/펼치기, 드래그 부모 재배치, 멀티 시트, Undo/Redo, JSON/SVG/PNG/Markdown 저장 |
| 5 | [`5_textdiff`](./5_textdiff/5_textdiff.html) ([min](./5_textdiff/5_textdiff.min.html)) | 텍스트 Diff 비교 | `v0.2.0` | `2026-12-19` | 분할/통합 Diff 비교, 공백·대소문자·빈줄 무시, 변경 구간 이동, unified diff(patch) 복사, 줄번호 거터 |
| 6 | [`6_sqlformat`](./6_sqlformat/6_sqlformat.html) ([min](./6_sqlformat/6_sqlformat.min.html)) | Oracle 9i SQL 포매터 | `v0.4.0` | `2026-12-19` | Oracle 9i 전용 SQL 자동 포맷팅, 구문 강조·괄호 매칭, 구문 단위 접기/펼치기, 테이블 ALIAS 목록 복사, 읽기 전용 결과 커서 표시 |
| 7 | [`7_minisheets`](./7_minisheets/7_minisheets.html) ([min](./7_minisheets/7_minisheets.min.html)) | 업무 미니 시트 보드 | `v0.2.0` | `2026-12-19` | N×M 미니 그리드·텍스트·클립보드 이미지·영역 박스·카드 연결선, 멀티 시트(이동·복사), IndexedDB 저장, `Ctrl+F` 전역 검색, 라이트박스, JSON/CSV/MD 저장 |

- 공용 자원: [`common`](./common/) (`v0.2.0`, `2026-12-19`) — Light/Dark 테마, Google Material Icons SVG Sprite(`common.svg`), 시트 탭 UI·삭제 확인 모달 자동 주입, 상단 툴바 접기 핸들, 최대화/복귀 컨트롤러, Undo/Redo 히스토리 매니저, 캔버스 뷰포트(Pan/Zoom), 색상 팔레트, IndexedDB KV 스토어, 20px 공용 격자 배경

---

## 실행 방법

별도 빌드나 서버 없이 바로 실행할 수 있습니다.

1. 저장소를 내려받거나 클론합니다.
2. 통합 허브로 실행하려면 [`index.min.html`](./index.min.html)(또는 개발용 [`index.html`](./index.html))을 브라우저에서 엽니다.
3. 특정 도구만 단독으로 실행하려면 각 폴더의 `<N>_<name>.min.html`(또는 `<N>_<name>.html`)을 직접 엽니다.

---

## 공통 기능 및 단축키

- **통합 허브 (`index.html`)**
  - `Alt + 1` ~ `Alt + 9`: 앱 빠른 전환
  - `Alt + B`: 좌측 사이드바(Activity Rail) 펼치기/접기
  - `Alt + W`: 현재 탭 닫기
  - `Alt + [` / `Alt + ]`: 이전/다음 열린 탭 전환
  - Dark/Light 테마 단일 키 동기화 (기본값: Dark)
- **앱 공통 조작**
  - **상단 메뉴 접기/펼치기**: 상단 중앙 수평 핸들 또는 `Alt + H`
  - **최대화 / 이전 화면 복귀**: 상단 `최대화` 버튼 또는 `Alt + M` (허브 내 실행 시 레일·탭 바도 함께 숨김, 화면 맞춤 지원 앱은 진입·복귀 시 자동 화면 맞춤)
  - **사이드 패널 접기/펼치기**: 패널 경계 중앙 핸들 클릭
  - **버전·수정일 표시**: 메인 작업 영역 우측 하단에 `v<버전> · <YYYY-MM-DD>` 자동 표시
- **캔버스 앱 공통 (`1`, `3`, `4`, `7`)**
  - 마우스 우클릭 드래그 또는 `Space + 드래그`: 화면 이동(Pan)
  - 마우스 휠 / `확대`·`축소` / 중앙 `%` 클릭(100% 초기화) / `화면 맞춤`
  - 하단 엑셀 스타일 멀티 시트 탭 (`+` 추가, 더블클릭 이름 변경, `×` 삭제 및 확인 모달)
  - 상단 시트 이동·복사 (`1`, `3`, `7`): 선택 항목·영역(내부 연결선 포함)을 다른 시트로 이동/복사, 겹침 시 `+32px` 자동 보정

---

## 폴더 구조

```text
singlepage/
├── index.html / index.css / index.js             # 통합 허브 (개발용)
├── index.min.html / index.min.css / index.min.js # 통합 허브 (압축 배포본)
├── common/
│   ├── common.svg                                # Material Icons 원본 Sprite (SSOT)
│   ├── common.css / common.min.css               # 공용 스타일시트
│   ├── common.js / common.min.js                 # 공용 유틸 + SVG Sprite 주입
│   ├── apps.js                                   # 전체 앱 자동 등록 매니페스트
│   ├── info.json                                 # 공용 자원 버전 메타
│   └── history/<version>.md                      # 공용 자원 변경 이력
├── <N>_<name>/
│   ├── <N>_<name>.html / .css / .js              # 앱 원본 소스
│   ├── <N>_<name>.min.html / .min.css / .min.js  # 앱 압축 배포본
│   ├── info.json                                 # 앱 버전·수정일 메타
│   ├── todo.md                                   # 할 일 목록
│   └── history/<version>.md                      # 버전별 작업 이력
└── .agents/                                      # 압축 빌드·릴리스 보조 스크립트
```

---

## Third-Party Notices

- **Google Material Icons** (`common/common.svg`): [Apache License 2.0](https://www.apache.org/licenses/LICENSE-2.0)

---

## License / 라이선스

### English
This software is licensed under the [PolyForm Noncommercial License 1.0.0](./LICENSE).

* **Permitted:** Personal study, research, experimentation, hobby projects, and noncommercial use by charitable, educational, or government organizations.
* **Prohibited:** Any commercial use, including selling the software, offering it as part of a paid service (SaaS/API), and **internal business use by for-profit entities (companies)**.
* **Commercial Licensing:** If you wish to use this software for commercial purposes or within a for-profit organization, please contact **wonsama@kakao.com** to obtain a separate commercial license.

---

### 한국어
본 소프트웨어는 [PolyForm Noncommercial License 1.0.0](./LICENSE) 에 따라 배포됩니다.

* **허용 범위:** 개인 학습, 연구, 실험, 취미 프로젝트 및 자선·교육·공공기관의 비영리 목적 사용
* **금지 범위:** 소프트웨어의 유료 판매, 유료 서비스(SaaS/API 등) 제공, 그리고 **영리 법인(기업)의 사내 업무 목적 사용**을 포함한 모든 상업적 이용
* **상용 라이선스 문의:** 영리 목적이나 기업 내부 업무용으로 사용하고자 하는 경우 **wonsama@kakao.com**으로 문의하여 별도의 상용 라이선스 계약을 체결하시기 바랍니다.
