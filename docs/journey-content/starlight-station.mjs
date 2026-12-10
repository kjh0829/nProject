import {msg} from '../locale.mjs';
export default {
  "id": "starlight-station",
  "name": msg("밤하늘 정거장"),
  "icon": "✦",
  "color": "#ded6ef",
  "intro": msg("마지막 열차가 별빛을 기다립니다. 흩어진 빛을 모아 하늘로 올라가는 길을 완성해주세요."),
  "ending": msg("열차의 불빛이 하늘에 긴 선을 그렸어요. 마지막 편지의 수신인은 바로 모아. “네가 걸어온 길도 누군가의 빛이야.” 별빛 배달 여행을 마쳤습니다."),
  "levels": [
    {
      "id": 11,
      "name": msg("별가루 승강장"),
      "subtitle": msg("모아: “마지막 편지는 어디로 가는 걸까?”"),
      "color": 2,
      "target": 24,
      "moves": 18,
      "ice": [
        14,
        15,
        20,
        21
      ]
    },
    {
      "id": 12,
      "name": msg("구름 위 선로"),
      "subtitle": msg("두리의 날개 끝에 별가루가 묻습니다."),
      "color": 3,
      "target": 26,
      "moves": 19,
      "ice": [
        7,
        10,
        14,
        21,
        25,
        28
      ]
    },
    {
      "id": 13,
      "name": msg("달빛 신호등"),
      "subtitle": msg("빛을 모으자 멈췄던 신호가 반짝입니다."),
      "color": 0,
      "target": 28,
      "moves": 20,
      "ice": [
        7,
        8,
        9,
        10,
        25,
        26,
        27,
        28
      ]
    },
    {
      "id": 14,
      "name": msg("마지막 환승"),
      "subtitle": msg("모아: “이제 마지막 길만 남았어.”"),
      "color": 1,
      "target": 30,
      "moves": 21,
      "ice": [
        7,
        8,
        10,
        14,
        21,
        25,
        27,
        28
      ]
    },
    {
      "id": 15,
      "name": msg("다시, 별빛 우체국"),
      "subtitle": msg("우체국 불빛이 두 사람을 기다리고 있습니다."),
      "color": 2,
      "target": 34,
      "moves": 22,
      "ice": [
        7,
        8,
        9,
        10,
        13,
        16,
        19,
        22,
        25,
        26,
        27,
        28
      ]
    }
  ]
};
