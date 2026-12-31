# 神籠 (카미코모리)

치에와 에비나가 함께 갇힌 저택에서, 서로 다른 것을 보고 말로 전해 푸는 2인 협동 3D 방탈출. 지금은 1구역(응접실)과 2구역(서재) 데모.

플레이: https://kamikomori.pages.dev (main에 푸시하면 자동으로 배포된다)

- `npm install` 후 `npm run dev`: http://localhost:8000
- `npm run build`: `dist/`에 배포용 파일을 만든다

| 파일 | 하는 일 |
| --- | --- |
| `src/script.js` | 대사, 자막, 힌트, 몸짓 |
| `src/rules.js` | 퍼즐 규칙과 상태 |
| `src/world.js`, `build.js`, `draw.js` | 방과 소품, 재질, 그림 |
| `src/script2.js`, `rules2.js`, `zone2.js`, `world2.js`, `draw2.js`, `snake.js` | 2구역의 대사, 규칙, 조작과 카메라, 방, 그림, 작은 뱀 |
| `src/actor.js` | 캐릭터. VRM으로 바꿀 때 `makeActor`를 교체한다 |
| `src/net.js` | 방 코드 연결. PeerJS 중개 서버로 만난 뒤 WebRTC로 직접 통신한다 |
| `src/music.js` | 배경 음악 |
