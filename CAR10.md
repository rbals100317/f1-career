# APEX SHIFT 2023 · 10.0 차량 제작 및 검증

## 원본과 편집

차량 원본은 `model.js`의 매개변수형 곡면과 조립 그룹, `engineering.js`의 팀별 설계·시즌 변경값, `lighting.js`의 CAR 정점 변형식이다. 각 팀의 단면을 바꾸면 같은 좌표계의 경기, 차량 분석실, 개러지 및 내보내기에 적용된다. Blender로 새로 만든 10개 독립 메시가 아니다. 공통 부품의 연결과 토폴로지를 공유하며 팀에 따라 형상과 일부 부품 수가 달라진다. Blender 원본 파일은 없다.

게임에서 +Y는 위, +Z는 전방, 단위는 m다. 내보낼 때 좌우축이 반전되고 차체가 6 mm 올라간다. `tools/export10.cjs`는 실제 GPU 정점 셰이더 출력으로 팀별 GLB를 만든다. `assets.js`는 각 정점의 원래 위치와 편집 위치 간 차이를 실시간 변형에 더한다. 무편집 원본과 내보내기 도구는 같은 버전을 함께 보관한다.

1. 소스 루트에서 `node tools/export10.cjs cars 1 -1,0,1,2,3,4,5`를 실행하고 출력된 로컬 주소를 WebGL 2 브라우저로 연다. 두 번째 인수는 실제 개최된 22개 경기의 순번이다. 출력 폴더에 이전 결과가 있으면 새로운 경로를 사용한다.
2. Blender에서 원하는 팀의 GLB를 열고 정점이나 조립 그룹을 수정한다. 배율, 원점, 재질 이름, 네 개 UV 채널을 유지한다. `TEXCOORD_0`은 표면 좌표이며 `TEXCOORD_1`부터 `TEXCOORD_3`은 정점 바인딩 데이터다. 뒤의 세 채널은 아틀라스 범위 밖의 값도 포함한다. UV 자동 정리·정규화 또는 양자화 시 실시간 변형이 깨질 수 있다.
3. 수정본을 게임에서 해당 팀에 불러온 후 차체 분해 및 DRS·조향을 확인한다. 원본 바인딩이 없는 새 메시는 정지 형상이다. 부품 단위 분해 이동과 동적인 정점 변형은 서로 다르다. 외부 모델의 애니메이션이나 기계 연결 관계를 추론하지 않는다. 원본 바인딩이 남은 편집 모델도 큰 형상 변경 후에는 노멀과 움직이는 축을 다시 확인해야 한다.

## 실제 변경

- 콕핏 앞 생존 셀과 노즈를 분리하고 고정용 격벽과 볼트를 넣었다. 짧은 모따기와 긴 평면이 만나는 구간에서 단면이 앞뒤로 역전되지 않도록 길이 방향 접선의 상한을 짧은 쪽 구간으로 설정했다.
- 프런트윙은 4개 에어포일의 중심선과 높이 변화를 다시 잡고, 양면 엔드플레이트, 조절 나사와 지지대를 추가했다. 속도 제곱에 따른 끝단 굽힘은 게임용 근사다. 압력장을 계산한 공탄성 해석은 하지 않는다.
- 팀별로 흡입구에서 후미까지 폭과 높이를 4개씩 제어한다. W14와 MCL60은 주요 패키지 전후에 서로 다른 폭·높이 곡선을 고른다. SF-23과 VF-23도 저상 채널과 다운워시 사양을 구별한다. AMR23의 채널은 캐나다 이후 깊고 좁아진다. 미러 오프셋, 노즈 납작함, 플로어 끝단 높이, 운전대 그립 형상에도 팀별 수치를 쓴다.
- 사이드포드 입구는 말아 넣은 립 뒤로 덕트, 메시와 핀이 이어진다. 모노코크 뒤에는 V6 실린더 뱅크, 플레넘, 흡기, 점화 커넥터, 6개 배기 1차관, 집합관, 터빈, 배기관, 고전압 배선, 하이브리드 장치 외피, 벨하우징 및 변속기 케이스를 만들었다. 내부는 공통 추정 모델이다. 제조사별 설계나 정비 절차를 재현하지 않는다.
- 리어윙, 플랩 및 작동봉의 축과 연결 핀 위치를 맞췄다. 상단 플랩의 최대 회전은 0.49 rad다. 피트에서 휠을 떼어도 업라이트와 디스크, 캘리퍼 및 허브가 남는다. 디스크와 허브는 바퀴와 함께 회전하고 패드와 냉각 덕트는 업라이트에 붙는다. 로커는 압축에 따라 움직인다. 서스펜션 전체의 간섭 검사나 모든 관절의 엄밀한 기구학 해석은 남았다.
- 고해상도 타이어의 트레드에 홈 경계를 따라 정점을 배치했다. 중간 타이어와 웨트의 배수 홈 깊이는 각각 최대 약 3.8 mm와 6.4 mm로 둔 시각적 추정이다. 측벽에서 숄더까지 곡률을 다듬고 몰드 식별선과 회전식 센터락, 매립한 육각 소켓을 추가했다. 기존 타이어 상태를 읽어 플랫스폿은 정점의 반경을 바꾸고 그레이닝·블리스터·고무 부착 흔적은 표면의 질감으로 표현한다.
- MASTER와 LOD 0에서 디스크는 두 마찰 링 사이를 베인으로 연결한다. 마찰 링 사이의 공기 통로는 8 mm로 추정했다. 캘리퍼 양쪽 몸체를 3개 브리지로 연결하고 고정 온도 센서와 배선, 브레이크 흡입구, 업라이트의 조향 포크와 잠금 칼라를 추가했다. 휠을 떼면 앞뒤 림의 서로 다른 깊이에 맞춘 스핀들이 보인다. 센서 모형 자체가 온도를 측정하지는 않는다.
- 위치가 어긋나던 프런트윙 조절구를 플랩 단면에 고정하고 전륜 위의 날개에 두께를 주었다. 사이드포드 패널 경계는 팀별 차체 곡면을 따라가며, 미러는 유리 앞을 가리던 덮개를 걷어내고 테두리를 붙였다. 헬멧은 하나의 연속 곡면에 턱 통풍구와 도색 띠를 얹고 실드에 가장자리 고무와 축을 넣었다.
- 운전대는 그립과 차체 브리지, 얇은 패들, 버튼 보호링, 다이얼 톱니, 후면 케이블을 갖는다. DRS·ERS 신호는 상단 두 버튼, 앞뒤 날개 설정과 ERS는 회전 다이얼, 변속 신호는 패들과 검지에 연결했다. 나머지 버튼은 일부 장식이다. 손가락은 구부린 곡선으로 모델링했으며 개별 관절의 접촉 해석은 없다. 두 팔은 어깨·손목 사이에서 팔꿈치 위치를 구하는 기존 방식이다.

## 규격 및 해석 범위

모델의 휠베이스는 팀에 따라 3.56~3.60 m, 앞·뒤 타이어 공칭 폭은 각각 355 mm와 450 mm, 무하중 타이어 최대 직경은 약 724 mm다. 타이어 식별 색띠와 밸브, 조향, 캠버와 변형이 적용된 외곽은 공칭값과 차이가 난다. 노즈 길이, 윙 각도, 연석을 넘을 때의 변위, 팀별 치수와 각 이벤트의 업데이트 양은 사진과 공개 설명을 바탕으로 조정한 게임 값이다. 실측·풍동 검증·차량 규정 인증은 하지 않았다.

### 시즌별 형상과 참고 자료

사진은 형상 비교에만 사용했다. 2023년 FIA [기술 규정 제7판](https://api.fia.com/sites/default/files/fia_2023_formula_1_technical_regulations_-_issue_7_-_2023-08-31.pdf), F1의 [서스펜션 배치 표](https://www.formula1.com/nl-NL/latest/article/explainer-whats-the-difference-between-pull-rod-and-push-rod-suspension.1I3wL4LEL0nQZbKZbx1Dhz) 및 메르세데스의 [운전대 기능 자료](https://www.mercedesamgf1.com/news/how-does-an-f1-steering-wheel-work)를 대조했다. 운전대 자료는 버튼 용도에만 참고했다.

| 차체 | 게임의 주요 변경 경기 | 비교에 활용한 자료 |
| --- | --- | --- |
| MCL60 | 아제르바이잔, 오스트리아, 영국, 싱가포르 | [상반기 형상](https://www.formula1.com/en/latest/article/tech-tuesday-mclarens-aggressive-solutions-to-the-challenges-of-2023.3KCm86jpeE9sqQpJhwTbWY), [후반기 윗면과 냉각 채널](https://nl.motorsport.com/f1/news/mclaren-upgrade-gewaagde-sidepods-f1-singapore/10520468/) |
| SF-23 | 스페인 | [상단 함몰부와 하부 형상](https://www.the-race.com/formula-1/ferrari-reveals-upgraded-f1-car-with-new-look-sidepods/) |
| RB19 | 아제르바이잔, 헝가리 | [흡입구 전후 비교](https://www.formula1.com/en/latest/article/tech-tuesday-analysing-red-bulls-significant-bodywork-upgrade-brought-to.ksCBb342Gi6eW7FNyRrJb) |
| W14 | 모나코, 벨기에 | [개막형 세로 인렛](https://www.formula1.com/en/latest/article/tech-analysis-mercedes-stick-to-their-guns-on-unique-sidepod-design-with-new.3mk8c8ec2hThECsxtusEdm), [모나코 인렛 비교](https://www.the-race.com/formula-1/what-mercedes-upgrades-show-us-and-whats-still-hidden/), [스파 인렛](https://www.planetf1.com/news/full-extent-mercedes-upgrades-belgian-gp) |
| FW45 | 캐나다 | [플로어와 미러](https://au.motorsport.com/f1/news/how-williams-has-overhauled-its-fw45-f1-car/10483711/) |
| AMR23 | 캐나다 | [상단 채널과 언더컷](https://www.formula1.com/pt-BR/latest/article/tech-tuesday-has-aston-martins-canadian-gp-upgrade-made-them-a-genuine.5vCgydlJ7oIdIsb8WsOEds) |
| VF-23 | 미국 | [다운워시와 후방 커버](https://www.motorsport.com/f1/news/how-haas-rented-austin-workshop-to-fit-f1-upgrades-after-tight-qatar-turnaround/10535190/) |
| AT04 | 싱가포르 | [측면 흡입구와 플로어](https://www.motorsport.com/f1/news/alphatauri-brings-major-update-package-to-f1-singapore-gp/10520379/) |
| A523 | 네덜란드, 싱가포르 | [상부 채널](https://www.formula1.com/en/latest/article/tech-analysis-alpine-make-big-changes-to-their-new-car-as-they-hunt-the-top.x9veFKvpCQlRPQ50PAY0R) |
| C43 | 싱가포르 | [싱가포르 업데이트 비교](https://www.formula1.com/nl-NL/latest/article/tech-tuesday-have-mclaren-and-other-teams-homed-in-on-red-bulls-secret.3yNLVYjAuFUzpBLHXZIoCK) |

차량 양쪽이 서로 다른 시점에 사양을 받은 사례나 구형 사양으로 복귀한 사례까지 반영하지 않았다. 메인 업데이트의 소개 시점과 모델이 채택한 값은 별개다. 채널 깊이, 미러 위치, 고온용 루버 수와 경기별 선택은 추정이다. A523 네덜란드의 기존 냉각 사양과 일부 팀의 소규모 변경은 현장 자료로 개별 확인하지 못했다.

## 정적 검사 결과

Node.js 24에서 `node tests/car10.cjs`를 실행했다. 아래는 팀별 변형·부품 숨김·GLB 변환 전 공통 메시의 값이다. GPU 바이트는 정점 및 인덱스 배열의 합이다. 셰이더와 텍스처 등 전체 VRAM은 포함하지 않는다.

| 단계 | 정점 | 삼각형 | 조립 그룹 | 인덱스 비트 | GPU 바이트 |
| --- | ---: | ---: | ---: | ---: | ---: |
| MASTER | 223,944 | 332,804 | 39 | 32 | 14,742,960 |
| LOD 0 | 153,607 | 210,242 | 39 | 32 | 9,896,040 |
| LOD 1 | 91,853 | 131,122 | 37 | 32 | 5,982,408 |
| LOD 2 | 20,051 | 31,170 | 27 | 16 | 1,149,468 |
| LOD 3 | 12,978 | 18,602 | 27 | 16 | 734,556 |
| LOD 4 | 2,978 | 4,380 | 16 | 16 | 169,224 |
| LOD 5 | 1,830 | 2,480 | 16 | 16 | 102,720 |

7단계 모두 인덱스가 같은 중복 면, 면적 0에 가까운 삼각형, 면 방향과 평균 정점 노멀이 반대인 삼각형, 면적이 무너진 UV 삼각형이 발견되지 않았다. 10팀 × 22라운드의 형상 프로필도 확인했다. `node tests/graphics.cjs`에서 처음 세 단계의 인덱스 재생성 검사도 통과했다. 검사 중에 위시본 조인트 중복, 휠의 단면 UV 겹침, 한쪽 실린더 뱅크의 면 방향 및 그립 곡선의 꺾임을 수정했다.

첫 세 단계에서 네 바퀴의 타이로드와 업라이트에 연결부가 존재하고, 디스크 반경과 스핀들 축 끝이 설계값에 맞는지 검사했다. MASTER와 LOD 0에서는 브레이크 통풍 간격 양쪽의 정점과 캘리퍼 바깥쪽의 림 내부 여유도 확인했다. 이 검사는 셰이더 변형 전의 정지 자세 기준이다.

바레인 개막전의 10팀 × 7단계를 내보내 `node tests/car10.cjs ../models10 --import`로 검사했다. GLB 70개의 합계는 410,025,112바이트, 7,266,080삼각형이다. 각 단계의 팀별 위치 버퍼가 서로 달랐고, 게임에 다시 불러왔을 때 70개 전부 사용 정점 전체가 변형에 연결되며 원본 대비 편집량이 0이었다. 내보내기에서는 팀별로 보이지 않는 루버와 플로어 부품의 면을 제외하므로 파일에서 사용하는 정점 수는 표의 공통 메시보다 적을 수 있다. 블렌더에서 편집해 재저장한 파일은 이 검사에 포함되지 않는다.

외향 노멀의 절대 방향, 서로 다른 정점을 쓴 겹치는 면, 모든 오픈 에지, 시뮬레이션 중 간섭은 이 검사만으로 판별할 수 없다. 별도 GLB 디렉터리를 `node tests/car10.cjs cars`에 넘기면 팀별 위치 버퍼의 구별, 파일 무결성, 버퍼 크기·인덱스·노멀과 정점 수를 검증한다. 마지막에 `--import`를 붙이면 게임의 GLB 해석기로 다시 읽어서 사용된 모든 정점이 실시간 변형에 연결되고 원본의 편집량이 0인지도 검사한다. 이 정적 검사는 목표 PC의 프레임 성능이나 220개 조합의 실제 주행 검사를 대신하지 않는다.
