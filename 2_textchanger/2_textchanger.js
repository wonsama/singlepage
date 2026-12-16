(function () {
    const THEME_KEY = "textchanger_theme_v1";

    const leftMenu = document.getElementById("left-menu");
    const rightMenu = document.getElementById("right-menu");
    const btnToggleLeft = document.getElementById("btnToggleLeft");
    const btnToggleRight = document.getElementById("btnToggleRight");
    const btnThemeToggle = document.getElementById("btnThemeToggle");
    const themeIconUse = document.getElementById("themeIconUse");

    const leftArea = document.getElementById("leftArea");
    const rightArea = document.getElementById("rightArea");
    const leftGutter = document.getElementById("leftGutter");
    const rightGutter = document.getElementById("rightGutter");
    const leftCursor = document.getElementById("leftCursor");
    const rightCursor = document.getElementById("rightCursor");
    const leftCount = document.getElementById("leftCount");
    const rightCount = document.getElementById("rightCount");
    const prefixInput = document.getElementById("prefixInput");
    const suffixInput = document.getElementById("suffixInput");
    const chkEncodePerLine = document.getElementById("chkEncodePerLine");

    const showToast = (message) => SPCommon.showToast(message, 1800);
    const themeCtrl = SPCommon.initTheme({
        storageKey: THEME_KEY,
        btn: btnThemeToggle,
        iconUse: themeIconUse
    });
    function loadTheme() { /* handled by SPCommon.initTheme */ }

    // 좌/우 메뉴 패널 토글
    function syncMenuButtons() {
        btnToggleLeft.classList.toggle("active-toggle", !leftMenu.classList.contains("collapsed"));
        btnToggleRight.classList.toggle("active-toggle", !rightMenu.classList.contains("collapsed"));
    }

    btnToggleLeft.addEventListener("click", function () {
        leftMenu.classList.toggle("collapsed");
        syncMenuButtons();
    });

    btnToggleRight.addEventListener("click", function () {
        rightMenu.classList.toggle("collapsed");
        syncMenuButtons();
    });

    // VS Code 스타일 라인번호 거터 + 활성 줄 강조 + Ln/Col 상태 동기화 (공통 유틸)
    const leftGutterCtrl = SPCommon.createLineGutter({ textarea: leftArea, gutter: leftGutter, cursorEl: leftCursor });
    const rightGutterCtrl = SPCommon.createLineGutter({ textarea: rightArea, gutter: rightGutter, cursorEl: rightCursor });

    // 엔터 기준 분리, 앞뒤 공백 제거 및 빈 줄 제외
    function parseValidLines(text) {
        return text
            .split(/\r?\n/)
            .map(function (line) {
                return line.trim();
            })
            .filter(function (line) {
                return line.length > 0;
            });
    }

    function updateCounts() {
        const leftItems = parseValidLines(leftArea.value);
        const rightItems = parseValidLines(rightArea.value);
        leftCount.textContent = "유효 항목: " + leftItems.length + "개";
        rightCount.textContent = "유효 항목: " + rightItems.length + "개";
        leftGutterCtrl.render();
        rightGutterCtrl.render();
    }

    // 대소문자 구분 없는 자연 정렬 비교 함수 (한글, 영문, 숫자 지원)
    function compareNatural(a, b) {
        return a.localeCompare(b, "ko", {
            sensitivity: "base",
            numeric: true
        });
    }

    // 단어 토큰 분리 (snake_case, kebab-case, camelCase, PascalCase, 공백 구분 모두 지원)
    function tokenizeIdentifier(str) {
        const trimmed = str.trim();
        if (!trimmed) return [];

        return trimmed
            .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
            .replace(/([A-Z]+)([A-Z][a-z])/g, "$1 $2")
            .split(/[^a-zA-Z0-9가-힣]+/)
            .filter(function (token) {
                return token.length > 0;
            });
    }

    function toCapitalize(line) {
        return line.toLowerCase().replace(/[a-z]/, function (ch) {
            return ch.toUpperCase();
        });
    }

    function toCamelCase(line) {
        const tokens = tokenizeIdentifier(line);
        if (tokens.length === 0) return "";

        return tokens
            .map(function (token, index) {
                const lower = token.toLowerCase();
                if (index === 0) return lower;
                return lower.charAt(0).toUpperCase() + lower.slice(1);
            })
            .join("");
    }

    function toPascalCase(line) {
        const tokens = tokenizeIdentifier(line);
        if (tokens.length === 0) return "";

        return tokens
            .map(function (token) {
                const lower = token.toLowerCase();
                return lower.charAt(0).toUpperCase() + lower.slice(1);
            })
            .join("");
    }

    function toSnakeCase(line) {
        const tokens = tokenizeIdentifier(line);
        if (tokens.length === 0) return "";

        return tokens
            .map(function (token) {
                return token.toLowerCase();
            })
            .join("_");
    }

    function toConstCase(line) {
        const tokens = tokenizeIdentifier(line);
        if (tokens.length === 0) return "";

        return tokens
            .map(function (token) {
                return token.toUpperCase();
            })
            .join("_");
    }

    function toKebabCase(line) {
        const tokens = tokenizeIdentifier(line);
        if (tokens.length === 0) return "";

        return tokens
            .map(function (token) {
                return token.toLowerCase();
            })
            .join("-");
    }

    function applyLineTransform(transformFn) {
        rightArea.value = leftArea.value
            .split(/\r?\n/)
            .map(transformFn)
            .join("\n");
        updateCounts();
    }

    // 중앙 이동 버튼: -> (좌측 -> 우측)
    document.getElementById("btnToRight").addEventListener("click", function () {
        rightArea.value = leftArea.value;
        updateCounts();
        showToast("원본 내용을 적용 영역으로 복사했습니다.");
    });

    // 중앙 이동 버튼: <- (우측 -> 좌측)
    document.getElementById("btnToLeft").addEventListener("click", function () {
        leftArea.value = rightArea.value;
        updateCounts();
        showToast("적용 내용을 원본 영역으로 반영했습니다.");
    });

    // 그룹 1: 대소문자 & 네이밍 변환
    document.getElementById("btnUpper").addEventListener("click", function () {
        rightArea.value = leftArea.value.toUpperCase();
        updateCounts();
    });

    document.getElementById("btnLower").addEventListener("click", function () {
        rightArea.value = leftArea.value.toLowerCase();
        updateCounts();
    });

    document.getElementById("btnCapitalize").addEventListener("click", function () {
        applyLineTransform(toCapitalize);
    });

    document.getElementById("btnCamel").addEventListener("click", function () {
        applyLineTransform(toCamelCase);
    });

    document.getElementById("btnPascal").addEventListener("click", function () {
        applyLineTransform(toPascalCase);
    });

    document.getElementById("btnSnake").addEventListener("click", function () {
        applyLineTransform(toSnakeCase);
    });

    document.getElementById("btnConst").addEventListener("click", function () {
        applyLineTransform(toConstCase);
    });

    document.getElementById("btnKebab").addEventListener("click", function () {
        applyLineTransform(toKebabCase);
    });

    // 그룹 2: 정렬, 정제, SQL IN
    document.getElementById("btnAsc").addEventListener("click", function () {
        const lines = parseValidLines(leftArea.value);
        lines.sort(compareNatural);
        rightArea.value = lines.join("\n");
        updateCounts();
    });

    document.getElementById("btnDesc").addEventListener("click", function () {
        const lines = parseValidLines(leftArea.value);
        lines.sort(function (a, b) {
            return compareNatural(b, a);
        });
        rightArea.value = lines.join("\n");
        updateCounts();
    });

    document.getElementById("btnUnique").addEventListener("click", function () {
        const lines = parseValidLines(leftArea.value);
        const uniqueLines = Array.from(new Set(lines));
        const removedCount = lines.length - uniqueLines.length;
        rightArea.value = uniqueLines.join("\n");
        updateCounts();
        if (removedCount > 0) {
            showToast("중복 " + removedCount + "건이 제거되었습니다.");
        }
    });

    document.getElementById("btnTrim").addEventListener("click", function () {
        const lines = parseValidLines(leftArea.value);
        rightArea.value = lines.join("\n");
        updateCounts();
    });

    document.getElementById("btnSqlIn").addEventListener("click", function () {
        const lines = parseValidLines(leftArea.value);
        const quoted = lines.map(function (item) {
            return "'" + item.replace(/'/g, "''") + "'";
        });
        rightArea.value = quoted.join(", ");
        updateCounts();
    });

    // 그룹 3: 접두사/접미사 일괄 추가 (AFFIX)
    function applyAffix() {
        const prefix = prefixInput.value;
        const suffix = suffixInput.value;
        const lines = parseValidLines(leftArea.value);
        rightArea.value = lines
            .map(function (line) {
                return prefix + line + suffix;
            })
            .join("\n");
        updateCounts();
    }

    document.getElementById("btnAffix").addEventListener("click", applyAffix);

    [prefixInput, suffixInput].forEach(function (inputEl) {
        inputEl.addEventListener("keydown", function (e) {
            if (e.key === "Enter") {
                e.preventDefault();
                applyAffix();
            }
        });
    });

    // 그룹 4~5: JSON 포맷 · URL · Base64 (UTF-8) · 문자열 이스케이프
    function encodeBase64Utf8(str) {
        const bytes = new TextEncoder().encode(str);
        let binary = "";
        const chunk = 0x8000;
        for (let i = 0; i < bytes.length; i += chunk) {
            binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
        }
        return btoa(binary);
    }

    function decodeBase64Utf8(str) {
        let normalized = str.replace(/\s+/g, "").replace(/-/g, "+").replace(/_/g, "/");
        while (normalized.length % 4 !== 0) {
            normalized += "=";
        }
        const binary = atob(normalized);
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i++) {
            bytes[i] = binary.charCodeAt(i);
        }
        return new TextDecoder("utf-8").decode(bytes);
    }

    function escapeStringLiteral(str) {
        return JSON.stringify(str).slice(1, -1);
    }

    function unescapeStringLiteral(str) {
        const map = {
            "\"": "\"",
            "'": "'",
            "\\": "\\",
            "/": "/",
            b: "\b",
            f: "\f",
            n: "\n",
            r: "\r",
            t: "\t"
        };
        return str.replace(/\\(u[0-9a-fA-F]{4}|["'\\\/bfnrt])/g, function (_, seq) {
            if (seq.charAt(0) === "u") {
                return String.fromCharCode(parseInt(seq.slice(1), 16));
            }
            return Object.prototype.hasOwnProperty.call(map, seq) ? map[seq] : seq;
        });
    }

    function applyTextOrLineTransform(transformFn, errorLabel) {
        const raw = leftArea.value;
        if (!raw) {
            showToast("변환할 내용을 입력해 주세요.");
            return;
        }
        try {
            if (chkEncodePerLine.checked) {
                rightArea.value = raw
                    .split(/\r?\n/)
                    .map(function (line) {
                        return line.length > 0 ? transformFn(line) : "";
                    })
                    .join("\n");
            } else {
                rightArea.value = transformFn(raw);
            }
            updateCounts();
        } catch (err) {
            showToast(errorLabel + ": " + (err && err.message ? err.message : "올바른 형식이 아닙니다."));
        }
    }

    document.getElementById("btnJsonPretty").addEventListener("click", function () {
        const raw = leftArea.value.trim();
        if (!raw) {
            showToast("정렬할 JSON을 입력해 주세요.");
            return;
        }
        try {
            rightArea.value = JSON.stringify(JSON.parse(raw), null, 2);
            updateCounts();
            showToast("JSON 정렬(Pretty)을 완료했습니다.");
        } catch (err) {
            showToast("JSON 구문 오류: " + err.message);
        }
    });

    document.getElementById("btnJsonMinify").addEventListener("click", function () {
        const raw = leftArea.value.trim();
        if (!raw) {
            showToast("압축할 JSON을 입력해 주세요.");
            return;
        }
        try {
            rightArea.value = JSON.stringify(JSON.parse(raw));
            updateCounts();
            showToast("JSON 1줄 압축(Minify)을 완료했습니다.");
        } catch (err) {
            showToast("JSON 구문 오류: " + err.message);
        }
    });

    document.getElementById("btnUrlEncode").addEventListener("click", function () {
        applyTextOrLineTransform(encodeURIComponent, "URL 인코딩 오류");
    });

    document.getElementById("btnUrlDecode").addEventListener("click", function () {
        applyTextOrLineTransform(decodeURIComponent, "URL 디코딩 오류");
    });

    document.getElementById("btnBase64Encode").addEventListener("click", function () {
        applyTextOrLineTransform(encodeBase64Utf8, "Base64 인코딩 오류");
    });

    document.getElementById("btnBase64Decode").addEventListener("click", function () {
        applyTextOrLineTransform(decodeBase64Utf8, "Base64 디코딩 오류");
    });

    document.getElementById("btnEscape").addEventListener("click", function () {
        applyTextOrLineTransform(escapeStringLiteral, "Escape 변환 오류");
    });

    document.getElementById("btnUnescape").addEventListener("click", function () {
        applyTextOrLineTransform(unescapeStringLiteral, "Unescape 변환 오류");
    });

    // 결과 복사 (로컬 file:// 환경 호환 폴백 포함)
    document.getElementById("btnCopy").addEventListener("click", function () {
        const text = rightArea.value;
        if (!text) {
            showToast("복사할 내용이 없습니다.");
            return;
        }
        SPCommon.copyText(text, "적용 결과가 클립보드에 복사되었습니다.", "복사에 실패했습니다. 직접 선택해 복사해 주세요.");
    });

    // 전체 초기화
    document.getElementById("btnClear").addEventListener("click", function () {
        leftArea.value = "";
        rightArea.value = "";
        prefixInput.value = "";
        suffixInput.value = "";
        updateCounts();
        leftArea.focus();
        showToast("입력 내용이 초기화되었습니다.");
    });

    leftArea.addEventListener("input", updateCounts);
    rightArea.addEventListener("input", updateCounts);

    // 초기화
    loadTheme();
    if (window.innerWidth <= 900) {
        leftMenu.classList.add("collapsed");
        rightMenu.classList.add("collapsed");
    }
    syncMenuButtons();
    updateCounts();
})();
