'use strict';
const fs=require('fs'),path=require('path'),assert=require('node:assert/strict');
process.chdir(path.join(__dirname,'../..'));
for(const name of ['venues','grid','engineering'])require('../'+name);
const shots={},items=[],groups=['차량','서킷','개러지','분해 관찰','게임 화면'];
function src(id){
 const ext=fs.existsSync('captures/'+id+'.webp')?'webp':'png';
 const bytes=fs.readFileSync('captures/'+id+'.'+ext);
 assert(bytes.length>14000,'small image '+id);
 shots[id]='data:image/'+ext+';base64,'+bytes.toString('base64');return id
}
function add(group,target,angle,key,note,paired=true){
 const a=paired?src('9-'+key):null,b=src('10-'+key);
 items.push({group,target,angle,a,b,note});
}
const names=Grid.teams.map((t,i)=>t.en+'  ·  '+Engineering.teams[i][0]);
const views=['정면','후면','좌측면','우측면','좌전방 45°','우전방 45°','좌후방 45°','우후방 45°','상단','하부','근접','단색 형상','콕핏 시점','프런트윙','사이드포드','리어윙','콕핏 내부','앞 서스펜션','타이어와 브레이크','개러지','전체 분해','파워유닛','허브와 디스크'];
const notes=[
 '노즈 끝과 앞날개 플랩 사이의 간격, 앞 타이어 숄더를 살펴봐.',
 '리어윙 지지대, 디퓨저 채널과 배기관의 배치를 비교해 봐.',
 '엔진 커버의 번호, 옆면 흡입구와 플로어의 높이를 비교해 봐.',
 '앞뒤 타이어 사이의 차체 단면과 어깨선에 주목해 봐.',
 '앞날개 조절 장치와 서스펜션 연결부가 함께 보이는 각도야.',
 '흡입구 테두리와 냉각부의 깊이, 커버의 굴곡을 볼 수 있어.',
 '뒷바퀴 주변을 감싸는 차체와 윙 지지대의 각도가 보여.',
 '후방 경고등, 빔윙과 뒷바퀴 안쪽 링크를 비교해 봐.',
 '사이드포드가 뒤로 갈수록 좁아지는 곡선과 플로어 윤곽을 확인해 봐.',
 '플랭크와 금속 스키드, 터널과 디퓨저를 아래에서 본 모습이야.',
 '타이어와 카본, 도장면이 같은 빛을 반사하는 방식이 달라.',
 '팀 도색을 줄여 패널 형상과 곡률을 비교하는 모드야.',
 '야스 마리나 78 m에서 촬영한 고정 장면이야. 계기판과 조향축을 함께 볼 수 있어.',
 '4단 날개 단면과 지지 브래킷, 조절 장치와 체결부를 확인해 봐.',
 '사이드포드의 냉각 통로와 표면을 따라 새겨진 팀 표기를 비교해 봐.',
 '윙 후면부터 액추에이터, 디스크와 배기구까지 한 시야에 담았어.',
 '패들, 로터리와 그립의 입체 구조를 확인할 수 있어.',
 '위시본과 타이로드가 업라이트로 연결되는 구조를 비교해 봐.',
 '타이어의 숄더와 측벽, 센터락 주위의 금속 표면을 살펴봐.',
 '동일한 최고 등급 개러지에서 촬영했어. 장비의 배치와 바닥 반사를 비교해 봐.',
 '일곱 조립 그룹을 서로 다른 방향으로 이동시킨 상태야.',
 '엔진 커버와 사이드포드를 열었어. 공개되지 않은 내부 배치와 치수는 추정값이야.',
 '휠을 분리하면 남는 브레이크 디스크와 허브가 보여.'
];
names.forEach((name,i)=>views.forEach((angle,j)=>add(j>=20?3:0,name,angle,'car'+i+'-'+j,notes[j],j<20)));
for(const c of [...Grid.circuits].reverse()){
 const uae=c.code==='UAE';
 const marks=uae?[3890,4100,4250,4325,4423,3450,176,293]:[({15:5165,20:1420,17:4230})[c.i]||340];
 for(const m of marks)add(1,c.city+'  ·  '+c.code,({176:'출발 직선',293:'지하 피트 출구',3450:'마리나 진입',3890:'마리나 관중석',4100:'호텔 서측',4250:'호텔 진입',4325:'공중 연결부',4423:'호텔 출구'})[m]||'추격 시점',c.code+m,
 '게임 기준 '+m.toLocaleString('ko-KR')+' m 지점. '+(uae?'마리나 외피와 지지대, 지붕, 선착장과 조명이 구간마다 달라져.':'동일한 위치와 시점에서 도로와 시설, 배경을 비교해 봐. 실측 지형과 차이가 있어.'));
}
for(let i=1;i<=5;i++)add(2,'Red Bull  ·  RB19','레벨 '+i,'bay'+i,'레벨에 따라 달라지는 정비 장비, 진단 패널과 수납 공간을 비교할 수 있어.');
for(const [key,name,descr] of [
 ['driving','직접 주행','브라우저에서 W 키를 입력해 달리는 장면이야. HUD와 속도 표시를 포함했어.'],
 ['onboard','시점 전환','같은 주행에서 C 키를 눌러 시점을 바꿨어.'],
 ['pack-grid','우천 야간 출발','야스 마리나 최후방에서 앞차 19대와 젖은 노면 반사를 볼 수 있어.'],
 ['perf-grid','건조 출발','성능 측정에 사용한 출발 그리드야.'],
 ['wheel-off','피트스톱','정비 도중 휠이 분리된 시점의 자세를 고정해 촬영했어.'],
 ['assembly','차량 분석실','전체 분해와 일곱 부품별 분리 거리를 조작할 수 있어.'],
 ['detail0','엔진룸','브라우저에서 GLB를 불러온 뒤 파워유닛 관찰을 선택했어.'],
 ['detail1','브레이크','휠과 브레이크를 따로 움직일 수 있는 상태야.'],
 ['detail3','DRS','리어윙의 가변 플랩과 액추에이터 작동 시연이야.'],
 ['play','메인 메뉴','실시간 개러지를 배경으로 사용해.'],
 ['poster1','포토 모드','야스 마리나의 호텔 아래에서 촬영한 전방 시점이야.']
])add(4,'APEX SHIFT 10.0',name,key,descr,false);
const paired=items.filter(x=>x.a).length;assert.equal(paired,234);assert.equal(Object.keys(shots).length,paired*2+41);
const rows=['perf','pack','pit'].flatMap((id,k)=>JSON.parse(fs.readFileSync('captures/10-'+id+'.json')).rows.map(r=>[k,...['q','fps','low1','min','frame','p99','worst','gpu'].map(j=>r[j]),r.memory?.max]));
const template=fs.readFileSync('src/tests/album10.html','utf8');
fs.writeFileSync('dist/APEX-SHIFT-10.0-Review.html',template.replace('/*gallery*/null',()=>JSON.stringify({items,groups,rows})).replace('/*images*/null',()=>JSON.stringify(shots)));
console.log(paired,'comparisons,',items.length-paired,'exclusive details,',rows.length,'benchmark rows');