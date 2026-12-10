import {msg} from '../locale.mjs';
export default {
  "id": "citrus-lane",
  "name": msg("귤빛 골목"),
  "icon": "☀",
  "color": "#f4d9b6",
  "intro": msg("불이 꺼진 별빛 우체국. 배달부 모아와 작은 새 두리가 첫 편지를 들고 골목으로 나섭니다."),
  "ending": msg("골목의 창문에 불이 하나둘 켜졌어요. 첫 편지에는 이렇게 적혀 있었죠. “기다려줘서 고마워.”"),
  "levels": [
    {
      "id": 1,
      "name": msg("첫 번째 편지"),
      "subtitle": msg("모아: “작은 한 수부터 시작해볼까?”"),
      "color": 0,
      "target": 10,
      "moves": 12,
      "ice": []
    },
    {
      "id": 2,
      "name": msg("귤나무 모퉁이"),
      "subtitle": msg("두리: “같은 빛을 모으면 길이 보여!”"),
      "color": 1,
      "target": 12,
      "moves": 12,
      "ice": []
    },
    {
      "id": 3,
      "name": msg("작은 징검길"),
      "subtitle": msg("돌다리를 건너자 편지가 가볍게 흔들립니다."),
      "color": 2,
      "target": 15,
      "moves": 14,
      "ice": []
    },
    {
      "id": 4,
      "name": msg("골목의 우체통"),
      "subtitle": msg("모아: “이번엔 한 번에 길게 이어보자.”"),
      "color": 3,
      "target": 18,
      "moves": 14,
      "ice": []
    },
    {
      "id": 5,
      "name": msg("창문이 켜지는 밤"),
      "subtitle": msg("첫 번째 수신인이 창문을 열었습니다."),
      "color": 0,
      "target": 22,
      "moves": 16,
      "ice": []
    }
  ]
};
