# APEX SHIFT 2023 · 6.0

[게임 열기](https://rbals100317.github.io/f1-career/)

2023년 22개 그랑프리를 바탕으로 만든 비공식 드라이버 커리어 게임입니다. 브라우저에서 index.html을 열거나 이 폴더를 정적 웹 서버로 제공합니다. WebGL 2에서 3D 주행과 사건 심의를 사용할 수 있습니다. 별도 패키지 없이 Node.js 24로 `node build.cjs`를 실행하면 상위 폴더의 dist에 오프라인 HTML을 만듭니다.

## 시작하기

- 메인 메뉴의 저장 슬롯에서 JSON을 빈 슬롯으로 불러옵니다. 새 저장 키는 apex-shift-v6-입니다. 같은 출처의 예전 슬롯은 읽기만 합니다. 다른 파일이나 주소에서 옮길 때는 먼저 기존 버전에서 내보내세요.
- 커리어의 연습 또는 예선에서 직접 주행, 시간제, 차고 열기를 선택합니다. P로 출차하고 다시 눌러 복귀합니다. ]로 1·4·12배속을 바꾸고 Y로 연습 프로그램, L로 피드백을 선택합니다. 결승 전략에서 연습 분석과 추천 정차를 확인하세요.
- 출발 전 포메이션과 클러치 방식을 선택합니다. 수동이면 E와 W를 누르고 소등 후 E를 뗍니다. F로 조작을 인계합니다. Esc로 일시 정지 후 저장하거나 내보냅니다.
- G와 숫자 0~6으로 무전을 요청하고 7·8·9로 수락·거절·유예합니다. [로 강수 관측, O로 챔피언십, M과 N으로 MFD를 조작합니다. Q는 설정에서 수동 DRS를 선택했을 때 사용합니다. C로 시점을 바꾸고 Z로 외부 HUD를 끕니다. 쉼표와 마침표를 누르면 고개를 돌립니다.
- 같은 탭의 결승 결과에서 심의 영상, 랩 코치와 다른 선택을 엽니다. 영상과 연습 복사본은 탭 메모리에서만 유지합니다. 계약과 관계, 인터뷰, 팀 오더는 가상의 커리어 사건입니다.

## 검증

작업 디렉터리는 이 README가 있는 소스 폴더입니다. 아래 테스트의 가상 시드와 값은 실제 선수가 기록한 수치가 아닙니다.

```sh
node tests/scenarios.cjs
node tests/scenarios.cjs 32
node tests/timed.cjs
node tests/parity.cjs
node tests/defence.cjs
node tests/handover.cjs
node tests/season.cjs
node tests/distance.cjs 21 5 11
node tests/compare.cjs
```

tests/scenarios.cjs의 45번은 FINAL_SAVE 환경변수에 지정한 경로로 최종전 연습 파일을 씁니다. 기존 세이브 경로를 지정하지 마세요. 이전 버전의 소스를 별도로 보유한 경우 `node tests/legacy.cjs <5.0 소스 폴더> <최종전 JSON>`으로 변환을 확인합니다. tests/browser.cjs와 tests/review.cjs의 비교 페이지는 로컬 시험용입니다.

## 규정과 적용 범위

세션 시계, 랩 인정, 무득점 및 동점, SC 및 VSC는 2023년 스포츠 규정 6·7·22·37~39·55·56조와 대회별 지침을 참고했습니다. [근거 자료 목록](evidence.json)과 아래 링크에서 개정판을 확인할 수 있습니다. 5.0의 기술 문서와 compliance.tsv는 해당 버전 당시의 기록입니다.

- [Sporting Regulations S4 · 02.22](https://www.fia.com/sites/default/files/fia_2023_formula_1_sporting_regulations_-_issue_4_-_2023-02-22.pdf)
- [Sporting Regulations S5 · 04.25](https://www.fia.com/sites/default/files/fia_2023_formula_1_sporting_regulations_-_issue_5_-_2023-04-25_0.pdf)
- [Sporting Regulations S6 · 08.31](https://www.fia.com/sites/default/files/fia_2023_formula_1_sporting_regulations_-_issue_6_-_2023-08-31.pdf)
- [Sporting Regulations S7 · 10.25](https://api.fia.com/sites/default/files/fia_2023_formula_1_sporting_regulations_-_issue_7_-_2023-10-25-v2.pdf)
- [바쿠 이벤트 노트 V4](https://www.fia.com/sites/default/files/decision-document/2023%20Azerbaijan%20Grand%20Prix%20-%20Race%20Director%27s%20Event%20Notes%20V4.pdf)
- [모나코 이벤트 노트 V3](https://www.fia.com/sites/default/files/decision-document/2023%20Monaco%20Grand%20Prix%20-%20Race%20Director%27s%20Event%20Notes%20V3.pdf)
- [스파 이벤트 노트 V2](https://www.fia.com/sites/default/files/decision-document/2023%20Belgian%20Grand%20Prix%20-%20Race%20Director%27s%20Event%20Notes%20V2.pdf)
- [몬차 이벤트 노트 V3](https://www.fia.com/sites/default/files/decision-document/2023%20Italian%20Grand%20Prix%20-%20Race%20Director%27s%20Event%20Notes%20v3.pdf)
- [야스 마리나 이벤트 노트 V3](https://www.fia.com/sites/default/files/decision-document/2023%20Abu%20Dhabi%20Grand%20Prix%20-%20Race%20Director%27s%20Event%20Notes%20V3.pdf)

연료와 마모 보정, 강수 경로와 예보 오차, SC 차량 속도와 수거 시간, AI 진로 평가, 벌칙의 정량 기준, 콕핏 비율, 차량 성능과 부품 개발 효과는 게임용 추정입니다. 일부 드라이버·팀·서킷 이름은 역사적 식별을 위해 사용하며 공식 인증 시뮬레이터가 아닙니다.

