# APEX SHIFT 11.0 · 그래픽 제작 기록

이 문서는 221–247의 구현 범위와 다음 작업을 구분한다. 실제 경기와 개러지, 포토 모드에서 쓰는 코드는 같은 프로젝트에 있다. 참고 작품의 모델과 셰이더를 가져오지 않았다. 아래에서 “근사”는 실측 데이터 또는 전체 광선 경로 계산을 생략했다는 뜻이다.

## 시각적 목표와 채택 근거

| 요청 | 반영한 기능 | 검증 범위와 다음 작업 |
|---|---|---|
| 221 | 차량 형상과 도장을 1순위로 두고 실제 계기판 시점과 차 밖, 야간, 폭우 장면을 맞춰 비교했다. | 상용 게임 최고 옵션과 동등하다는 판정은 내리지 않았다. 형태와 재질의 일관성이 우선이다. |
| 222 | WebGL 2 순방향 렌더링, 인스턴스, 2개 그림자 범위, 반사 큐브, 별도 색·깊이 버퍼와 화면 후처리를 사용한다. | 8개 근거리 광원 구조에서 추가 G-buffer와 타일별 광원 목록 유지 비용을 피했다. WebGPU 어댑터와 기기 생성까지 확인했으며 별도 WebGPU 렌더러는 없다. WebGL 1과 2D 대체 경로는 기존 수준이다. |
| 223 | meshoptimizer 1.3의 인덱스·정점 재배열을 외부 공정에 시험했다. Khronos 검사기와 엔진의 리그 검사로 교차 검증했다. | 실행 모델의 인덱스 순서는 유지했다. 모의 캐시 결과를 FPS로 환산하지 않았다. TEXCOORD_1–3을 삭제하거나 정규화하면 원래 부품과 연결되지 않는다. |
| 224 | 아래 일곱 CC0 표면의 원본 컬러·법선·거칠기 21장을 WebP 14장으로 패킹했다. 외부 CDN은 필요 없다. | 타이어·카본·도장·데칼·유리와 식생은 주로 자체 생성한다. 모든 소재를 외부 자료로 대체하지 않았다. |
| 225 | 실물 표면을 표현한 재질 데이터와 자체 지형·돌·관목을 조합했다. | 촬영 원본과 서킷 측량 점군이 없어 독자적인 사진 측량, 고밀도 스캔 메시의 리토폴로지와 베이킹은 수행하지 않았다. |
| 226–227 | 스카이라이트와 태양 직사광에 이동 구름의 차폐를 적용했다. 큐브 최저 해상도에서 방향별 간접광을 근사하고 야스 호텔 중심 주변에 거리 기반 색 번짐을 더했다. | 간접광은 환경 프로브와 수식에 의한 근사다. 다중 반사 GI, 거리장, SSGI는 사용하지 않는다. |
| 228 | 동적 HDR 큐브, 주변 차량의 단순화 형상, 개러지 안쪽의 박스 투영, 거칠기에 따른 밉 단계와 젖은 노면 평면 반사를 조합한다. | 6면을 시간 분할한다. 화면 바깥 차량은 주 카메라의 가시성 검사에서 제외될 수 있다. 경사로에서 단일 반사면에 따른 오차가 있다. SSR은 없다. |
| 229 | WebGPU 지원 GPU와 노출된 기능을 조사했다. | 테스트 브라우저에 하드웨어 광선 추적 기능이 노출되지 않았다. BVH 소프트웨어 추적, 실시간 RT, 경로 추적은 미구현이다. 정지 사진에 래스터 누적을 쓴다. |
| 230 | 타이어·하부·윙의 접촉 음영, 먼 범위와 가까운 범위 사이의 보간, texel 단위 고정, 깊이 비교와 다중 PCF, 개러지 차체 자체 그림자를 적용했다. | 주요 태양광이나 작업등 방향을 기준으로 한다. 모든 조명에 개별 그림자를 만들지 않으며 극단적 각도에서 누출이 남을 수 있다. |
| 231 | 양쪽 깊이 차를 사용하는 화면 공간 접촉 음영으로 경사면의 오검출을 줄였다. 기존 부품별 차폐와 바닥 접촉 맵도 사용한다. | 완전한 GTAO 구현은 아니다. 화면 밖 정보는 표면별 차폐로 보완한다. |
| 232 | 주 화면 RGBA16F, 깊이 24비트, 선형 조명과 필름형 곡선, 하이라이트 탈채도, 디더링, 터널·야간 노출 적응을 구현했다. | HDR은 내부 처리다. 최종 출력은 SDR이다. 부동소수점 렌더 타깃이 없으면 바로 SDR로 출력한다. |
| 233 | 고도·태양 각도별 산란 근사, 여러 규모의 구름과 얇은 상층운, 구름 가장자리 광량, 원거리 대기와 지평선 아래 지표를 구현했다. | 3차원 구름 광선 적분이나 실측 기상 관측은 없다. 시간 변화는 경기에서 주어진 해와 야간 비율을 따른다. |
| 234 | 스파의 산 능선, 숲 군집과 수목의 가지, 잔디, 자갈, 몬자 식생, 야스와 싱가포르 건축물을 보강했다. | 식생은 근거리 지오메트리와 원거리 평면을 혼합한다. 세부 측정은 [PLACES11.md](PLACES11.md)에 있다. |
| 235 | 1K 재질 쌍을 회전·다중 스케일로 혼합했다. 골재, 구역별 잔디와 흙, 콘크리트, 자갈, 차선 고무, 연석과 배수 흔적을 표현한다. | 해상도는 원본 한 타일 기준 1024다. POM과 전 구역 가상 텍스처 스트리밍은 없다. |
| 236 | 팀별 도장 거칠기·금속도, 미세 플레이크, 별도 클리어코트 하이라이트, 직조 무늬의 거리별 감쇠, 오염·물방울을 적용했다. | 소재 파라미터는 육안으로 조정한 추정치다. 카본 매핑은 부품별 투영을 써서 이음매가 남는다. |
| 237 | 256×7 물리 셀의 수분·고무·찌꺼기를 사용한다. 비가 멈춰도 주변 셀이 젖어 있으면 반사를 유지한다. 수막별 거칠기·파문, 타이어 물보라와 차량 표면 빗방울을 그린다. | 작은 웅덩이와 얇은 파문은 시각 효과다. 타이어 접지에는 셀 단위 수분만 사용한다. 유체 역학 격자는 없다. |
| 238 | 바람과 공기 저항, 중력, 바닥 튕김, 과열 브레이크·엔진 연기, 잔디·자갈 조각을 인스턴스로 그린다. | 궤적은 CPU에서 계산한다. 굴절형 배기 열기와 모든 고장 상황의 효과 검증은 남아 있다. |
| 239–240 | 지원 장치에서 MSAA를 해상도와 모드에 맞춰 최대 4배 요청한다. 화면 경계 보정, 미세한 블룸과 고속 주변부 흐림을 더했다. 정지 상태 F8에서 초점 거리·조리개와 픽셀 위치를 달리한 4회 또는 16회 선형 누적을 지원한다. | 고속 레이스에 시간 누적을 사용하지 않아 해당 방식의 잔상을 피한다. 실제 물체별 속도 버퍼는 없고 원거리 가는 선은 여전히 떨릴 수 있다. |
| 241–242 | 압축 재질을 비동기로 한 번 디코딩하고 장면 사이에 공유한다. 기본 재질 대체 경로와 단일 HTML 빌드를 유지했다. | 첫 GPU 컴파일과 전체 코스 생성은 여전히 로딩 비용이 있다. 일부 연산은 기존 워커에서 수행하고, 현재 뷰의 메시 범위와 인스턴스를 선별해 그린다. |
| 243–245 | 6개 프리셋과 주행·포토 모드 구분, 12가지 상황 13쌍 비교, 20대 출발과 주행·사진 저장을 검증했다. | 성능 수치, 시험 시간, 비교 입력과 한계는 [성능 기록](PERFORMANCE11.md) 참조. |
| 246–247 | 개별 소스와 내보내기·재현 도구, 계측 파일, 이전 제작 기록을 보존했다. | 다음 단계는 팀별 독립 차체 단면과 콕핏 스캔, 인물 리깅, 변형 정점의 탄젠트 연속성, 프로브 사각지대, 프레임 최저치 개선이다. |

## 참고 자료와 도구 선택

- [Forza Horizon 5 환경](https://forza.net/news/exploring-forza-horizon-5-biomes-and-seasons)과 [촬영](https://forza.net/news/forza-photo-guide)에서는 생태 구역마다 색과 나무 모양을 바꾸는 점, 셔터와 구도를 별도로 다루는 방식을 참고했다. [Forza Motorsport](https://forza.net/news/forza-motorsport-the-most-technically-advanced-racing-game-ever-made/)는 반사에 보이는 주변 구조물을 점검하는 기준으로 삼았다.
- [GT7 Scapes](https://www.gran-turismo.com/us/gt7/manual/scapes/01)는 정지 촬영에서의 구도와 조리개, [ACC 개발 인터뷰](https://www.unrealengine.com/developer-interviews/assetto-corsa-competizione-leans-into-realism-to-create-the-ultimate-racing-sim)는 젖은 노면의 변화와 운전자 시점을 살펴보는 데 참고했다. Automobilista 2는 시간과 날씨의 연속성을 살피는 시각적 기준으로 삼았다. 상용 게임과 같은 장면을 직접 실행해 수치로 비교하지 않았다.
- [Three.js](https://github.com/mrdoob/three.js), [Babylon.js](https://github.com/BabylonJS/Babylon.js)는 장면 관리와 PBR, WebGPU 경로를 검토했다. 현행 셰이더가 차량별 변형, 피트와 분해 상태, 인스턴스별 속성을 공유해, 이중 렌더러나 대규모 이식 대신 해당 코드를 확장했다. [Filament](https://google.github.io/filament/Filament.html)의 미세면과 코팅 개념, [Khronos 샘플 렌더러](https://github.com/KhronosGroup/glTF-Sample-Renderer)의 표준 재질 경로도 검토했다. 이 프로젝트들의 렌더링 코드를 배포하지 않는다.
- [glTF Transform](https://github.com/donmccurdy/glTF-Transform), [Blender glTF IO](https://github.com/KhronosGroup/glTF-Blender-IO), [xatlas](https://github.com/jpcy/xatlas)는 정점과 보조 UV가 유지되는 작업에만 활용할 후보다. 라이브 리그에는 자동 UV 교체와 임의 정점 병합을 적용하지 않았다. [KTX-Software](https://github.com/KhronosGroup/KTX-Software)는 트랜스코더와 기기별 형식을 추가해야 하므로 현재는 WebP와 WebGL 텍스처 배열을 사용한다. [IBL Sampler](https://github.com/KhronosGroup/glTF-IBL-Sampler)의 사전 처리는 고정 HDR 환경에 적합하나 경기는 이동식 큐브의 밉을 쓴다. [Spector.js](https://github.com/BabylonJS/Spector.js) 대신 엔진 카운터와 GPU 시간 쿼리를 사용했다.
- [Meshroom](https://github.com/alicevision/Meshroom), [AliceVision](https://github.com/alicevision/AliceVision), [COLMAP](https://github.com/colmap/colmap)은 여러 시점 촬영본 정합에, [MeshLab](https://github.com/cnr-isti-vclab/meshlab)과 [Blender](https://github.com/blender/blender)는 메시 편집에 검토했다. [Poly Haven](https://polyhaven.com/license)의 자료는 포함하지 않았다. 이 목록은 선택 근거이며 모든 후보의 속도 벤치마크가 아니다.
- [WebGPU 규격](https://www.w3.org/TR/webgpu/) · [WebGL 부동소수점 대상](https://developer.mozilla.org/en-US/docs/Web/API/EXT_color_buffer_float) · [Khronos glTF Validator](https://github.com/KhronosGroup/glTF-Validator) · [meshoptimizer](https://github.com/zeux/meshoptimizer)

## 배포 재질과 사용 조건

[ambientCG의 CC0 1.0 안내](https://docs.ambientcg.com/license/)에 따라 수정·재배포 가능한 소재를 사용했다. 원본의 변환 전 SHA-256과 가져온 미러 저장소는 [재질 목록](art/materials11.json)에 담았다. 1K JPG의 Color와 NormalGL, Roughness를 읽고 색상 지도 한 장과 XY 법선·거칠기 지도 한 장으로 변환했다. 파일명과 입력 순서는 tools/pack-scans.cjs에 있다.

| 원본 | 적용 부분 |
|---|---|
| [Asphalt010](https://ambientcg.com/a/Asphalt010) | 도로의 색상, 법선, 거칠기 |
| [Grass004](https://ambientcg.com/a/Grass004) · [Ground003](https://ambientcg.com/a/Ground003) | 잔디와 흙의 혼합 |
| [Gravel004](https://ambientcg.com/a/Gravel004) | 자갈 구역 |
| [Concrete008](https://ambientcg.com/a/Concrete008) | 피트 바닥, 콘크리트 구조물, 연석 |
| [Metal006](https://ambientcg.com/a/Metal006) | 금속 광택과 거칠기 변화 |
| [Rock001](https://ambientcg.com/a/Rock001) | 거친 표면의 미세 요철 |

검사용 [meshoptimizer 1.3](https://github.com/zeux/meshoptimizer/tree/v1.3)은 MIT이며 소스 묶음의 tools/meshoptimizer에 원문 라이선스를 포함했다. Khronos 검사기는 별도 도구로 실행했고 검사 결과만 포함했다. 위 라이선스는 추가한 외부 재질 또는 도구에만 적용된다. 기존 팀명·상표까지 포함한 게임 전체에 대한 사용권을 뜻하지 않는다.
