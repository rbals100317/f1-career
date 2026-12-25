# 2023 경기 운영 대조표

기준은 2023년 8월 31일자 경기·기술 규정과 아래 대회 문서다. 게임에서 재현되는 범위와 단순화한 부분을 구분했다. 실제 결정을 대체할 수 없으며 전 라운드의 모든 개정 이력과 지침을 소급해 대조하지는 못했다.

| 범위와 근거 | 게임에서 작동하는 부분 | 제한과 확인 방법 |
|---|---|---|
| 경기 규정 6·7조 | 그랑프리·스프린트 별도 배점, 단축 구간, 최속 랩, 메인 레이스 순위별 동점 비교. 9.0에서 완주 랩과 최종 시간이 정확히 같은 경우 해당 순위 점수를 나눔 | 경기 도중의 순위는 잠정치다. 계측 분해능을 별도 모사하지 않는다. 완전 동률인 시즌은 판정 대기로 표시. tests/events9.cjs, parity.cjs |
| 4월 위원회와 주말 구성 | 22개 그랑프리와 6개 스프린트. 바쿠·오스트리아·스파·카타르·미국 오스틴·상파울루. 스프린트 그리드와 본선 그리드 분리 | 시간제 연습과 Q 18·15·12분, SQ 12·10·8분 및 단축 모드가 공존. 바레인 FP1, 몬자 Q, 바쿠 SQ 시계는 timed.cjs에서 실행 |
| 30조 타이어·ATA | 일반 슬릭 S/M/H 8·3·2, 스프린트 6·4·2, 헝가리와 이탈리아 4·4·3. ATA 건조 예선 H/M/S, SQ M/M/S. 중고 세트와 반납, 5랩 이상 건조 결승에서 슬릭 2종 확인 | 짧은 게임은 예외. 추가 평가용 세트와 경기별 공급사 지정 일련번호 전수 미반영. officials.cjs, systems.cjs |
| 카타르 별도 지침 | 실제 거리 57랩 결승에서 세트당 18랩 제한과 기존 사용 이력 확인. distance.cjs의 20대 테스트에서 플레이어 3정차 | 단축판은 상한 미적용. 공급사의 랩별 감산표, 안전 점검 전체 미반영 |
| 28·29조 부품 및 그리드 | ICE, 터보, K, H는 초반 세 라운드 3기, 바쿠부터 4기. ES·CE 각 2, 배기 8, 케이스와 기어 트레인 각 4. 교체·재사용·강등, 피트 출발 | 게임 수명과 손상 추정치 적용. 무단 개봉·봉인 감독은 생략. officials.cjs, systems.cjs |
| 기술 규정 4·5조 및 에너지 흐름 | 798 kg 기준, 연료 질량, 연료 유량, MGU-K 120 kW, 랩당 배터리 사용 4 MJ 및 K 회수 2 MJ, 플랭크와 연료 검사 | 센서 공차, 실제 동력계 시험, 모든 검사 지점·국소 마모는 미재현. power.js와 race.js, officials.cjs |
| 22조와 대회 지도 | DRS 검출선 시차 1초 미만, 활성화 구간, 재개 지연, 제동과 물기, 고장에 따른 해제. 가동 플랩을 하중 모델에 연결 | 수분 임계값으로 경기감독 결정을 근사. 코스별 거리와 피트 경로는 게임 좌표로 환산. rules.cjs, circuits9.cjs |
| 출발·중립화·재개 | 점프 스타트·클러치, 포메이션 옵션, 구간 황기, SC·VSC·적기, 대열·랩다운과 재출발, 파편 회수 | 사고 차단과 수습 시간은 휴리스틱. 정찰 랩, 모든 마셜 지시, 적기 중 실제 허용 작업 목록과 실물 견인 동작 미재현. scenarios.cjs, parity.cjs |
| 접촉·트랙 리미트·페널티 | 차체 중첩, 방어, 이득, 피트 과속과 출차, 시간·드라이브스루·정지 후 출발·실격·벌점. 일부 마지막 구간은 다음 랩도 삭제 | 모든 코너에 동일한 기준을 쓰는 부분이 있다. 이의 제기, 재심과 항소 절차 미구현. defence.cjs, officials.cjs |
| 바레인 31번 사례 | 벌칙 대기가 끝나야 정비를 시작하도록 분리. systems.cjs에서 5초 대기 후 작업, 교체한 부품만 복구하는 동작 확인 | 실제 당시의 조기 작업 오류나 후속 판정을 그대로 재생하는 시나리오는 없음 |
| 아부다비 11번 사례 | 손상과 귀책 판정을 분리하고, 경합 중 접촉·속도·진로를 기반으로 사고를 판정 | 당시 6번 코너 충돌의 원본 텔레메트리는 없음. 실제 판정 일치율을 주장하지 않음 |
| 62조 분류와 결과 | 우승자 주행 랩에 대한 90% 기준 및 검차 후 잠정 순위 변경, 벌칙 반영 | 타임라인 정정, 공동 우승 상금 및 FIA 재량 판단 미재현. systems.cjs |
| 재정 규정 및 ATR | 개발·수리·지출 한도와 풍동·CFD 사용량, 제조 지연을 별도로 관리 | 예산 값과 비용은 게임 밸런스용. 실제 팀 회계, 제외비용·환율·감사 전체를 대조한 계산은 아님 |

## 참고한 자료

- FIA [2023 경기 규정 Issue 6](https://api.fia.com/sites/default/files/fia_2023_formula_1_sporting_regulations_-_issue_6_-_2023-08-31.pdf) · [기술 규정 Issue 7](https://www.fia.com/sites/default/files/fia_2023_formula_1_technical_regulations_-_issue_7_-_2023-08-31.pdf) · [재정 규정 Issue 16](https://api.fia.com/sites/default/files/fia_formula_1_financial_regulations_-_issue_16_-_2023-08-31.pdf)
- [2023 국제스포츠규정 색인](https://www.fia.com/regulation/document/123?page=17)과 [12월 발행 부록 H](https://www.fia.com/sites/default/files/appendix_h_2023_published_06.12.2023.pdf). 색인 및 시즌 말 참고 자료로 각 대회의 당시 적용본은 추가 확인 필요.
- [4월 25일 F1 위원회](https://api.fia.com/news/formula-1-commission-meeting-250423) · [이탈리아와 헝가리 대체 타이어 배정](https://www.formula1.com/it-IT/latest/article/what-tyres-will-the-teams-and-drivers-have-for-the-2023-italian-grand-prix.6h2cQeDiNp8Wqs6lj4ArWJ) · [카타르 타이어 지침](https://www.fia.com/news/fia-statement-treatment-tyres-2023-fia-formula-1-qatar-grand-prix-update)
- [아부다비 코스·피트 도면](https://www.fia.com/sites/default/files/decision-document/2023%20Abu%20Dhabi%20Grand%20Prix%20-%20Event%20Notes%20-%20Circuit%20Map%2C%20Pit%20Lane%20Drawing%20and%20Red%20Zone.pdf) · [바레인 31번 판정문](https://www.fia.com/sites/default/files/decision-document/2023%20Bahrain%20Grand%20Prix%20-%20Offence%20-%20Car%2031%20-%20Failure%20to%20Serve%20a%20Penalty%20.pdf) · [아부다비 11번 판정문](https://www.fia.com/sites/default/files/decision-document/2023%20Abu%20Dhabi%20Grand%20Prix%20-%20Infringement%20-%20Car%2011%20-%20Causing%20a%20collision.pdf)

