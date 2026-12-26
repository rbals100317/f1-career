# APEX SHIFT 12 차량 제작 기록

## 범위와 한계

이번 배포본의 외장 원본은 `body12.js`의 팀별 제어점과 `models12/edits`의 JSON 10개다. 열 팀의 노즈, 모노코크 앞쪽, 엔진 커버, 좌우 냉각 입구와 사이드포드, 플로어 외곽, 윙 단면 제어점이 모두 다르다. 2023년 실제 경기 순서로 220개 팀·대회 조합에 27개 외장 사양을 배정했다. 같은 팀의 두 드라이버는 동일한 사양을 쓴다. 경기별 냉각과 기존 차체 제어값이 추가로 반영된다.

공개 기술 자료에서 형상 변화의 방향을 읽고 게임의 좌표와 조립 위치에 맞춰 직접 그렸다. 아래 숫자는 제작자가 추정한 게임 치수다. 실차 CAD, 사진측량, 실측 결과나 팀 인증을 확보하지 못했다. 기사 이미지, 공식 로고 파일, 다른 게임의 모델·코드는 이 제작물에 넣지 않았다. 사진과 게임 카메라를 15개 이상 동일 구도로 보정해 겹치는 검증, 10대의 무도색 외형을 사람에게 제시하는 식별 시험은 남아 있다. 좌표 차이는 객관적으로 확인했지만 실차 오차나 사람의 식별률을 뜻하지 않는다.

## 팀별 자료와 적용 범위

|차량|게임에서 달라지는 부분|확인한 자료와 남은 추정|
|---|---|---|
|RB19|저상 노즈, 길어진 하단 입술, 안쪽으로 잘린 허리, 뒷바퀴 앞 급격한 수축. 아제르바이잔에서 입구를 넓히고 낮춘 뒤 헝가리에서 입구 높이와 상단 골을 다시 변경|[Autosport의 두 업데이트 비교](https://www.autosport.com/f1/news/whats-changed-with-red-bulls-new-f1-sidepods/10498043/)와 [기술 회고](https://www.motorsport.com/f1/news/f1-tech-review-deep-dive-how-marginal-gains-made-red-bulls-rb19-so-good/10559452/). 곡률과 내부 덕트는 추정|
|SF-23|높은 바깥 능선과 상단 함몰, 넓은 루버. 스페인부터 수로를 낮춘 후방 경사면과 새 입구|[스페인 패키지](https://www.autosport.com/f1/news/ferraris-new-red-bull-style-f1-sidepods-revealed-in-spain-/10476904/). 단면 깊이는 추정|
|W14|초기 세로 덕트와 좁은 포드, 측면 충돌구조 덮개. 모나코부터 가로 덕트와 넓은 몸체, 벨기에에서 입구와 선반 수정|[모나코 정비 사진 해설](https://www.motorsport.com/f1/news/monaco-gp-f1-technical-images-explained/10473521/)과 [스파 패키지](https://www.motorsport.com/f1/news/mercedes-revamps-sidepods-as-part-of-w14-f1-upgrade/10501063/). 실차 전륜 하드포인트 실측 자료 없음|
|MCL60|개막전, 아제르바이잔 플로어, 오스트리아 포드와 플로어, 영국 전방 윙, 싱가포르 입구와 선반, 최종전 윙 설정 교체|[McLaren 시즌 회고](https://www.mclaren.com/racing/formula-1/2023/one-of-the-greatest-turnarounds-in-f1-history/)와 [FIA 싱가포르 자료](https://www.fia.com/news/f1-tech-updates-singapore-grand-prix). 최종전 윙·빔윙 치수는 게임 추정이며 새 실차 패키지 도입을 뜻하지 않음|
|AMR23|상부 수로, 캐나다에서 높고 깊어진 안쪽 통로와 더 파인 전방 측면|[F1 캐나다 분석](https://www.formula1.com/en/latest/article/tech-tuesday-has-aston-martins-canadian-gp-upgrade-made-them-a-genuine.5vCgydlJ7oIdIsb8WsOEds). 통로 바닥 형상은 추정|
|A523|좁은 포드, 높은 어깨와 깊은 홈. 네덜란드 루버 설정, 싱가포르 입구와 플로어 변경|[F1 공개차 분석](https://www.formula1.com/en/latest/article/tech-analysis-alpine-make-big-changes-to-their-new-car-as-they-hunt-the-top.x9veFKvpCQlRPQ50PAY0R)과 [FIA](https://www.fia.com/news/f1-tech-updates-singapore-grand-prix). 네덜란드 루버 선택은 추정|
|FW45|캐나다부터 포드, 플로어, 미러 지지점과 리어윙 엔드플레이트 수정|[캐나다 차체 분석](https://www.autosport.com/f1/news/how-williams-has-overhauled-its-fw45-f1-car/10483717/). 브레이크 내부와 헤일로 구조는 공유|
|VF-23|오스틴부터 넓은 상단 홈을 줄이고 하강하는 후방 표면, 덕트와 하단 윤곽 수정|[시즌 기술 회고](https://www.motorsport.com/f1/news/f1-tech-review-haas-placed-last/10561130/). 드라이버별 구형 패키지 재사용은 생략|
|AT04|싱가포르부터 입구와 허리, 미러 지지점 및 플로어 수정|[싱가포르 기술 분석](https://www.autosport.com/f1/news/alphatauri-brings-major-update-package-to-f1-singapore-gp/10520352/). 내부 냉각은 추정|
|C43|가운데 얇은 블레이드와 분할 흡기구, 싱가포르 입구와 플로어 수정|[공개차의 롤후프](https://www.autosport.com/f1/news/how-the-last-sauber-built-alfa-offers-f1-2023-evolution-clues/10429093/)와 [FIA](https://www.fia.com/news/f1-tech-updates-singapore-grand-prix). 내부 구조 강도와 규정 인증은 평가하지 않음|

현가장치 형식의 참고 자료는 [F1의 풀로드와 푸시로드 해설](https://www.formula1.com/en/latest/article/explainer-whats-the-difference-between-pull-rod-and-push-rod-suspension.1I3wL4LEL0nQZbKZbx1Dhz)이다. 10개 팀이 동일한 툴로 제작되며 조립 좌표계, 하부 내부 부품, 타이어, 현가 링크 기본 구조, DRS 회전축 등은 공유한다. 볼트·포트·루버 등 근거리 세부 형상과 부품 분해 연결부에는 간략화가 남았다. 모든 부품이 실제로 조립 가능한 제조설계 수준은 아니다.

## 형상 편집

전방은 +Z, 위는 +Y다. 좌우는 X에 대해 대칭이다. 원본의 길이 단위는 mm이며 게임은 m로 변환한다. 내보내는 자세에서 X 방향을 뒤집고 기준 Y를 6 mm 올린다. 단면 사이를 곡선 보간한다. `stages`는 0부터 시작하는 대회 번호 순서로 덮어쓰며 지정되지 않은 부위는 직전 사양을 유지한다.

|필드|숫자의 순서|
|---|---|
|nose, tub, cover|Z, 중심 높이, 반폭, 반높이. Z 오름차순|
|pod|Z, 바깥쪽 X, 어깨 높이, 하단 높이, 상부 골 깊이, 하부 파임, 가장자리 휨. Z 내림차순|
|perimeter|좌우 단면 지수, 하부 기울기, 상단 골 중심, 골 반폭, 노즈 단면 지수|
|inlet|입구 중심 X·Y, 반폭, 반높이, Z, 뒤로 젖힘, 하부 돌출, 모서리 지수, 기울기|
|floor|목 폭, 단차, 앞 입술, 중앙, 뒤 노치, 핀 수|
|wing|내측 상승, 중간 상승, 바깥쪽 말림, 후퇴, 플랩 각도 보정, 빔윙 길이|

편집용 데이터만 추출하거나 기존 edits의 사본을 수정한다. 컴파일러가 형식과 제어점 순서를 검사한다. 생성한 파일을 검토하고 body12.js에 반영한 후 본편을 다시 빌드한다. Node 24에서 src 기준으로 실행한다. 생성 도구는 기존 결과물에 덮어쓰지 않는다.

```
node tools/panels12.cjs extract ../fresh
node tools/panels12.cjs compile ../fresh ../body12-draft.js
node tests/cages12.cjs
```

## 본편, GLB와 Blender

- 본편은 WebGL 2에서 차량과 경기 사양에 따라 원본으로 메시를 만든다. `Model.formula(2,1,lod>0,0,false,lod,false,{team,round})`의 마지막 인수 두 값은 모두 0부터 시작한다. 기본 차체를 가져온 외부 차량으로 교체하면 명시적으로 선택한 파일이 우선한다.
- `view.js`는 생성 메시의 CPU 저장량 152 MiB, GPU 기본 차량 155 MiB 또는 전시실 74 MiB를 정리 기준으로 쓴다. 텍스처, 일시 사용 중인 버퍼, 사용자 파일, 전체 게임 메모리를 제한하는 수치가 아니다. 가까운 경쟁차 L0는 지원 환경에서 Worker가 생성하며 준비 중에는 L1을 쓴다. 반사 대리 모델과 구형 바인딩에는 공통 형상 경로를 유지한다.
- 포드 외피에 둘레 호 길이를 반영했다. U는 4에서 5 사이에 앞뒤 위치를 기록하고 V는 좌우 같은 방향으로 증가한다. 이음매는 안쪽이다. 급격한 굴곡에서 글자와 카본 왜곡이 일부 남을 수 있다. GLB에는 기본 PBR과 정점색을 넣는다. 본편의 실시간 리버리, 조명, 표시 장치와 동일하게 보려면 게임으로 연다.
- `models12`에는 개막전 10팀의 MASTER와 L0부터 L5까지 70개가 있다. 다른 경기는 아래에서 첫 번째 숫자로 1–22를 고른다. 22는 아부다비다. Chrome과 Playwright가 설치된 제작 환경에서 실행한다. 실제 게임은 설치할 필요가 없다.
- `TEXCOORD_0`는 렌더 UV다. `TEXCOORD_1`은 기준 자세 X·Y, `TEXCOORD_2`는 Z와 원본 정점 번호+1, `TEXCOORD_3`은 12010+팀 번호와 8×대회 번호+LOD+2다. 여기서 두 번호는 0부터 시작한다. 네 채널을 모두 보존한다. 0–1 정규화, 압축 양자화, 중복 정점 병합과 임의 재분할은 바인딩을 손상시킬 수 있다. 제어점 수를 바꾸면 원본의 정점 번호가 달라질 수 있으므로 이전 생성기도 보존한다.

```
node tools/offline12.cjs ../abu12 22 0
node tests/car12.cjs ../models12
python tools/blender12.py --check ../models12
blender -b --factory-startup --python-exit-code 1 -P tools/blender12.py -- ../models12 ../blend12
```

마지막 명령은 새 Blender 프로세스용이다. [glTF 가져오기](https://docs.blender.org/manual/en/latest/addons/scene_gltf2.html)를 이용해 MASTER의 부품과 UV 수를 확인하고 편집용 JSON을 텍스트 블록에 넣어 팀별 파일로 저장한다. 이 환경에는 Blender가 없어 실제 BLEND 저장과 재수입은 검증하지 못했다. 배포 원본은 GLB와 JSON 및 JS이며 BLEND는 포함하지 않았다. Python 사전 검사에서 10개 MASTER의 파일 해시, 메타데이터, 부품 39개씩과 UV 네 채널을 확인했다.

## 검증 기록

- `tests/cages12.cjs`에서 220개 대회 연결과 27개 L1 메시의 서로 다른 위치 배열을 확인했다. 81,438개 포드 외피 정점에서 U 위치, V 범위, 법선 길이를 검사했다. 실제 Worker 생성 코드를 독립 JS 환경에서 실행해 RB19 헝가리, W14 바레인, C43 싱가포르 L0의 동기 계산과 정점·인덱스가 일치했다. 브라우저 스레드 지연을 측정하는 시험과는 별개다.
- `tests/car12.cjs`에서 12.0, 11.0, 10.0 각각 70개씩 총 210개의 파일 해시, 실제 가져오기, 속성 및 정점 연결을 검사했다. 12.0 파일 합계는 487,227,392바이트, 8,703,266삼각형이다. MASTER 한 대당 387,938–396,346삼각형이다. 10.0 생성기의 7단계 정점·인덱스는 기존 기록과 일치했다.
- 12.0 개막전 10팀 L0의 게임 정점 셰이더에서 조향, 현가장치 27 mm 이동, 로커, DRS 플랩·작동기, 포드·바닥·노즈 분해와 원위치 복귀를 확인했다. 11.0은 기존 검사 기록을 재검토했다. RB19 리어 부품 107 mm 이동 후 다시 읽기와 채널 삭제 시 거부도 확인했다. 모든 시즌 사양의 모든 부품을 검사한 결과는 아니다.
- Khronos glTF Validator 2.0.0-dev.3.10에서 12.0 GLB 70개 오류 0, 경고 0이다. 게임 전용 UV를 표준 재질이 사용하지 않는다는 정보 메시지 등은 유지했다. 상세 내역은 `tests/results/khronos12.json`과 `tests/results/cages12.txt`에 있다.

## 실루엣 대조

11.0과 12.0의 개막전 L0를 16방향에서 1 m당 259픽셀로 직교 투영했다. 각 방향에서 두 실루엣에 공통으로 들어가지 않는 면적을 합집합 면적으로 나눴다. 정점색, 로고, 음영은 계산에서 제외했다. 0%는 동일한 외곽선을 뜻한다. 아래 수치는 실차 오차율이 아니다.

|비교 대상|11.0|12.0|
|---|---:|---:|
|차량 전체, 팀 45쌍 평균|2.534%|2.539%|
|차량 전체, 가장 유사한 쌍|AT04와 C43 1.27%|AT04와 MCL60 1.44%|
|차량 전체, 가장 다른 쌍|AMR23과 W14 4.34%|AMR23과 W14 3.69%|
|모노코크, 노즈, 엔진 커버, 에어박스, 핀, 사이드포드 6종, 팀 45쌍 평균|9.38%|8.51%|
|외장 6종, 가장 유사한 쌍|SF-23과 VF-23 3.11%|SF-23과 VF-23 4.31%|

전체 차체 평균 차이는 거의 같고 외장 6종의 평균 차이는 줄었다. 팀별 외곽선 식별성이 일괄 개선됐다고 판단할 근거는 부족하다. 후속 수정에는 비슷한 AT04와 MCL60, SF-23과 VF-23의 실차 측·상면 사진과 카메라 보정이 우선이다. 차이율만 높이기 위해 형상을 과장하지 않았다.

다음 명령은 출력 폴더별로 두 버전의 팀과 각도를 선택하는 독립 실행형 `compare.html` 및 수치 원본 `overlap.json`을 만든다. 각 HTML은 Chrome에서 열어 중첩 그림과 각도 선택을 확인했다.

```
node tests/silhouettes12.cjs ../models12 ../silhouettes12 ../../v11/models11
node tests/silhouettes12.cjs ../models12 ../panels12 ../../v11/models11 --panels
```

