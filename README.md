# 오늘 뭐 먹지?

예산, 인원, 기분, 날씨, 맵기를 고르면 어울리는 메뉴 3개를 이유와 함께 추천하는 웹 서비스입니다.
인터넷 프로그래밍 및 응용 텀 프로젝트로 만들었습니다.

## 주요 기능

- **메뉴 추천**: 조건에 맞지 않는 메뉴를 제외한 뒤 점수를 매겨 상위 3개를 보여 줍니다.
- **메뉴 찾기**: 이름·설명 검색, 종류·가격 필터, 정렬
- **찜·기록**: 찜한 메뉴는 추천 점수가 올라가고, 최근 3일 안에 먹은 메뉴는 내려갑니다.
- **날씨 연동**: Open-Meteo에서 서울 날씨를 가져와 자동으로 선택합니다. 실패하면 직접 고를 수 있습니다.

## 기술 스택 (MERN)

| 구분 | 기술 |
|---|---|
| 프런트엔드 | React, Vite |
| 백엔드 | Node.js, Express |
| 데이터베이스 | MongoDB, Mongoose |
| 외부 API | Open-Meteo |

## 추천 점수

| 조건 | 점수 |
|---|---|
| 기분이 맞음 | +4 |
| 날씨가 맞음 | +3 |
| 찜한 메뉴 | +2 |
| 2명 이상이 나눠 먹는 메뉴 | +1 |
| 최근 3일 안에 먹음 | -5 |

동점이면 무작위로 순서를 정합니다. 코드는 `server/src/recommend.js`에 있습니다.

## 폴더 구조

    client/src   React 화면
    server/src   app.js(API), models.js(DB), recommend.js(추천), weather.js(날씨), dishes.js(메뉴 데이터)
    server/test  추천 로직 테스트

## API

| 메서드 | 경로 | 설명 |
|---|---|---|
| GET | `/api/weather` | 서울 현재 날씨 |
| GET | `/api/dishes?q=&category=&maxPrice=&sort=` | 메뉴 검색 |
| POST | `/api/recommend` | 메뉴 추천 |
| GET, PUT, DELETE | `/api/favorites`, `/api/favorites/:slug` | 찜 |
| GET, POST, DELETE | `/api/history`, `/api/history/:id` | 먹은 기록 |

## 실행 방법

Node.js 22 이상과 MongoDB(로컬 또는 Atlas)가 필요합니다.

1. `server/.env.example`을 `server/.env`로 복사하고 `MONGODB_URI`를 채웁니다.
2. `npm run build`
3. `npm start` 후 http://localhost:4000 접속

테스트: `npm test`

메뉴 44개는 서버가 시작될 때 자동으로 저장됩니다.

## 참고

- 가격은 직접 정한 예상 금액이며 실제 매장 가격과 다릅니다.
- 로그인 대신 브라우저에 저장한 임의의 ID로 사용자를 구분합니다.
- 개발 과정에서 AI 도구(Claude)를 활용했습니다.
