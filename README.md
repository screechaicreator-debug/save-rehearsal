# 저장 리허설

무료 편집 앱, 5초로 미리 저장해 보기.

사이트: https://save-rehearsal.web.app

무료 편집 앱으로 편집을 시작하기 전에, 5초짜리 연습 영상을 한 번 저장해 보고 워터마크, 화질, 추가된 장면, 길이, 소리가 달라졌는지 확인하는 정적 사이트. 영상은 방문자의 기기에서만 확인하고 어디에도 올리지 않는다.

첫 화면에서 앱을 누르면 AI 답이 그 앱의 워터마크를 뭐라고 말했는지, 홈페이지 설명은 어떤지, 직접 저장해 보니 어땠는지 한 장에 보여 준다. 2026-12-27 주에는 캡컷이 나온 AI 답 33개 중 9개만 워터마크를 말했고, 없다 2개, 있다 2개, 그때그때 다르다 5개로 갈렸다 (`/ai-says/`).

## 실행
Node 22와 ffmpeg가 필요하다. 설치할 패키지는 없다. 시험용 영상은 저장소에 없으니 `npm test` 전에 `npm run clips`를 한 번 돌린다 (글자를 그릴 때 Windows의 맑은 고딕을 쓴다).

    npm run clips    연습 영상과 시험용 영상 만들기
    npm test         확인하는 코드(src/analyze.js)와 데이터 코드 시험
    npm run build    dist/ 만들기
    npm run serve    http://localhost:5180
    npm run cards    공유 그림 만들기 (Chrome과 ffmpeg 필요). build 뒤에 돌리고 build를 한 번 더 한다
    npm run says     사람이 읽고 나눈 data/ai-says.json이 받은 원본과 맞는지 검사
    npm run fetch    이번 주 GenRank 데이터 받기 (.env에 GENRANK_API_KEY. `.env.example` 참고)

배포할 때는 `SITE_URL`에 공개 주소를 넣고 `npm run release`를 돌린다. 주소가 없으면 멈춘다. 공유 그림과 sitemap 주소에 쓰인다.

## 매주 갱신
`npm run fetch` 뒤에 AI 답을 읽어 `data/ai-says.json`을 고치고, `npm run says`, `npm run build`. 읽은 주가 다르면 화면에 "아직 읽는 중"이라고 나오고 지난 분류를 쓰지 않는다. 지난주 횟수는 `data/week.json`의 `last`에 남아 "지난주와 달라진 AI 추천"에 쓰인다. 최신 완료 주와 다른 결과가 섞이면 멈추고 `data/week.json`을 바꾸지 않는다. 방문자의 브라우저는 API를 부르지 않는다.

## 문제가 생겼을 때 화면에 나오는 안내
| 상황 | 안내 |
|---|---|
| 새 주의 자료를 받지 못해 숫자가 10일 이상 됨 | 맨 위에 어느 주 자료인지 알림 (`#stale`) |
| 질문의 답에 앱 이름이 없음, 질문이 없음 | 앱을 직접 고르라고 안내 |
| 예시 영상이 2초 넘게 안 옴, 20초 넘게 안 옴, 실패 | 느리다고 알림, 그만두고 다시 누르라고 안내 |
| 확인이 8초 넘게 걸림 | 기다려 달라고 알림 |
| 열 수 없는 파일, 다른 영상, 세로 화면 | 이유와 다시 저장하는 법 |
| 확인 코드를 못 불러옴, 자바스크립트 꺼짐 | 새로고침하거나 켜라고 안내 |

## 휴대폰
화면은 휴대폰(375px)을 먼저 맞췄다. 앱 고르기는 옆으로 밀고, AI 답은 답 하나가 한 칸인 필름으로 보여 준다. 아이폰과 안드로이드에는 받은 영상을 찾는 법을 따로 안내하고, 결과는 휴대폰의 공유 창으로 보낸다 (글만 보내고 영상은 보내지 않는다).

## 데이터
- 출처: GenRank.com API v2. 쓴 경로: `/runs`, `/categories`, `/categories/{key}/questions`, `/questions/results`.
- `data/week.json`: 질문, 앱 이름, GenRank.com 페이지 주소, 답에 나온 횟수만 있다. 횟수는 우리가 셌고 GenRank 점수가 아니다. 답변 원문은 넣지 않는다.
- `data/ai-says.json`: AI 답이 앱의 워터마크를 없다(no), 있다(yes), 그때그때 다르다(may) 중 무엇으로 말했는지. 사람이 읽고 나눴다. 답변 원문은 넣지 않는다.
- `data/tools.json`: 앱별 홈페이지 설명 요약, 원문 주소, 읽은 날, 직접 저장해 본 결과(`tried`). 사람이 관리한다. `genrank`는 같은 앱을 가리키는 GenRank의 이름들이다.
- 받은 원본(`data/raw/`)과 키(`.env`)는 저장소에 올리지 않는다.
