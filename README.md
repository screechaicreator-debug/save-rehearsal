# 저장 리허설

무료 편집 앱, 5초로 미리 저장해 보기.

사이트: https://save-rehearsal.web.app

무료 편집 앱으로 편집을 시작하기 전에, 5초짜리 연습 영상을 한 번 저장해 보고 워터마크, 화질, 추가된 장면, 길이, 소리가 달라졌는지 확인하는 정적 사이트. 영상은 방문자의 기기에서만 확인하고 어디에도 올리지 않는다.

## 실행
Node 22와 ffmpeg가 필요하다. 설치할 패키지는 없다. 시험용 영상은 저장소에 없으니 `npm test` 전에 `npm run clips`를 한 번 돌린다 (글자를 그릴 때 Windows의 맑은 고딕을 쓴다).

    npm run clips    연습 영상과 시험용 영상 만들기
    npm test         확인하는 코드(src/analyze.js)와 데이터 코드 시험
    npm run build    dist/ 만들기
    npm run serve    http://localhost:5180
    npm run cards    공유 그림 만들기 (Chrome과 ffmpeg 필요). build 뒤에 돌리고 build를 한 번 더 한다
    npm run fetch    이번 주 GenRank 데이터 받기 (.env에 GENRANK_API_KEY. `.env.example` 참고)

배포할 때는 `SITE_URL`에 공개 주소를 넣고 `npm run release`를 돌린다. 주소가 없으면 멈춘다. 공유 그림과 sitemap 주소에 쓰인다.

## 매주 갱신
`npm run fetch` 뒤에 `npm run build`. 최신 완료 주와 다른 결과가 섞이면 멈추고 `data/week.json`을 바꾸지 않는다. 방문자의 브라우저는 API를 부르지 않는다.

## 데이터
- 출처: GenRank.com API v2. 쓴 경로: `/runs`, `/categories`, `/categories/{key}/questions`, `/questions/results`.
- `data/week.json`: 질문, 앱 이름, GenRank.com 페이지 주소, 답에 나온 횟수만 있다. 횟수는 우리가 셌고 GenRank 점수가 아니다. 답변 원문은 넣지 않는다.
- `data/tools.json`: 앱별 홈페이지 설명 요약, 원문 주소, 읽은 날, 직접 저장해 본 결과(`tried`). 사람이 관리한다. `genrank`는 같은 앱을 가리키는 GenRank의 이름들이다.
- 받은 원본(`data/raw/`)과 키(`.env`)는 저장소에 올리지 않는다.
