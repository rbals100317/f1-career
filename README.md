# APEX SHIFT 2023 · 9.0

2023 시즌을 바탕으로 만든 비공식 브라우저 레이싱 게임입니다. [바로 플레이](https://rbals100317.github.io/f1-career/)

8.0의 기존 주행과 커리어를 이어서 차량, 서킷, 조작, 경기 운영, 화면을 개편했습니다. 야스 마리나의 석양과 지하 피트 출구, 팀별 시즌 패키지와 좌우 미러를 확인해 보세요. 타임 트라이얼에서 구간을 선택하면 시작선 기준 거리로 표시한 코너를 반복 연습할 수 있습니다. 시나리오 10개는 커리어와 분리됩니다.

한 파일로 구성된 빌드는 인터넷 연결 없이 실행할 수 있습니다.

## 실행과 저장

- 즉시 실행하려면 dist 폴더의 APEX-SHIFT-9.0.html을 Chrome 또는 Edge에서 엽니다. WebGL 2에서 개러지와 전체 3D 화면을 지원합니다. src/index.html로 소스 버전도 실행할 수 있습니다.
- 바로 주행을 선택하면 최근 선택한 타임 트라이얼 코스가 열립니다. 처음에는 야스 마리나입니다. 주행 화면에서 W로 출발합니다.
- 새 커리어에서 드라이버와 소속팀을 고르고 팀 개러지를 설정합니다. 원하는 경우 초기값으로 바로 시작합니다. 패독에서 팀 개러지 관리를 열어 변경할 수 있습니다.
- 브라우저와 주소가 같을 때는 기존 저장 키도 읽습니다. 파일 경로나 도메인이 바뀌면 저장이 별개로 보일 수 있습니다. 기존 버전의 저장 슬롯에서 내보낸 JSON 파일을 새 버전의 빈 슬롯으로 가져오세요. 먼저 원본을 보관하세요. 개인 조작 설정은 브라우저에 별도로 저장됩니다.
- 기본은 STANDARD입니다. 가속만 하면 코너에서 그대로 나갈 수 있습니다. 레이싱 라인은 경로 안내입니다. F는 별도의 자동 운전입니다.

| 키 | 기능 |
|---|---|
| W / S 또는 ↑ / ↓ | 가속 / 브레이크 |
| A / D 또는 ← / → | 좌우 조향 |
| E, = 또는 숫자패드 +, − | 클러치 누르기, 수동 상승, 수동 하강 |
| Shift / Q | ERS 추월 / 수동 DRS |
| P / T / I | 피트 요청, 다음 타이어, 진입 제한 |
| C / F / V | 카메라, 자동 주행, 레이싱 라인 표시 |
| M / N / H | MFD 전환, 접기, 텔레메트리 |
| Tab / 백틱 | 타이밍 타워 펼치기 / 지도와 근접 레이더 전환 |
| F8 | 포토 모드. 주행 정지 상태에서 시점과 색상을 조정하고 PNG 저장 |
| Esc | 일시 정지 또는 뒤로 |
| 개러지에서 드래그, 휠, Shift 드래그 | 시점 회전, 줌, 평행 이동 |
| 개러지 1인칭에서 WASD, Q / E | 앞뒤·좌우 이동, 높이 조절 |

게임패드는 좌측 스틱, RT 가속, LT 제동, LB 클러치, RB 추월, A와 X 변속을 사용합니다. 물리 기기 없이 합성 신호로만 검증했습니다. SIMULATION에서는 출발할 때 E를 누르고 있다가 출발 신호에 맞춰 놓고 기어를 직접 올리세요.

## 세팅

- 기본 추천값과 BALANCED, HIGH DOWNFORCE, LOW DOWNFORCE, QUALIFYING, RACE, WET이 있습니다. 입력 범위는 각 기준의 ±2단계이며 ERS는 3단계입니다. 연료를 줄이면 완주 시 필요한 여유가 줄어듭니다.
- 개러지의 VISUAL ONLY가 기본입니다. CAREER LINKED를 선택하면 작업·조달·분석·훈련에 영향을 줍니다. 본사는 수치 관리 화면입니다. 실차 시설 수준, 형상과 상용 타이어 계수는 게임 추정입니다.
- CUSTOM에서 조작 보조 14개와 반응 수치 8개를 개별 관리합니다. SIMULATION에서 제동 잠김과 급가속 스핀이 일어날 수 있습니다. 자동화된 피트 내 동작과 경기 규정 제한은 별개입니다.

## 검증 자료

- [요청 범위·구현 현황·남은 작업](STATUS9.md)
- [팀별 모델과 형상 검수](CAR9.md) 및 [서킷과 피트 출구](CIRCUITS9.md)
- [그립·제동·방향 전환·팀별 주행 비교](PHYSICS9.md)
- [경기 규정 근거와 게임의 예외](FIA9.md)
- [1080p 성능 측정](PERFORMANCE9.md)

## 개발과 재현

소스 루트에서 Node.js를 실행합니다. 별도의 패키지 설치 없이 빌드할 수 있습니다. 개발용 웹 진입점은 index.html입니다. JS와 CSS의 버전 문자열을 맞추고 node build.cjs를 실행하면 상위 dist 폴더에 단일 실행 파일이 생성됩니다. GitHub Pages에서는 모듈 파일을 그대로 제공하고 결과 계산에 accelerate.js를 사용합니다. 로컬 단일 HTML은 브라우저 본문에서 계산을 나눠 처리합니다.

```shell
node build.cjs
node tests/suite9.cjs integration works graphics physics handling officials rules defence handover parity inputs systems timed scenarios season distance events9 circuits9 bends9 academy9 rates
node tests/grip9.cjs
node tests/matrix9.cjs
node tests/matrix9.cjs wet
node tests/matrix9.cjs keys
node --expose-gc tests/sustained.cjs 2
node tests/release9.cjs
```

- 로컬 QA 서버는 127.0.0.1의 8989 포트에서 실행됩니다. /9/play로 게임을 열고 /9/models, /9/all, /9/art, /9/perf, /9/pack에서 렌더와 성능 기록을 만듭니다. 같은 경로의 기존 QA 출력은 갱신됩니다. 이전 버전 비교에는 별도 8.0 HTML의 경로를 첫 번째 인수로 넘긴 후 /8/album을 실행합니다.
- tests/runs9가 9.0 회귀시험 기록입니다. tests/results의 이전 자료는 STATUS9.md에 정리했습니다. tests/legacy.cjs는 5.0 소스 루트와 야스 마리나 예제 저장 데이터 경로가 별도로 필요합니다. 개인 저장 데이터는 포함하지 않습니다.
- 원본 3D 메시·텍스처는 model.js, engineering.js, world.js, lighting.js와 surface.js 등에서 생성합니다. 정적 GLB 내보내기는 CAR9.md를 참조하세요. 실시간 손상, 타이어와 운전대 작동, 센서와 리버리는 게임 안에서 확인할 수 있습니다.
- 커리어는 같은 브라우저와 출처에서 세 개 슬롯을 사용합니다. 기존 버전 저장을 불러올 수 있어도 진행 중인 레이스의 물리는 새 버전을 따릅니다. 9.0은 자체 저장 키와 직전 백업을 쓰며 저장 공간이 부족하면 화면에 안내합니다.
