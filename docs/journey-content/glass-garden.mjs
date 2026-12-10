import {msg} from '../locale.mjs';
export default {
  "id": "glass-garden",
  "name": msg("유리 온실"),
  "icon": "❋",
  "color": "#d5e6d5",
  "intro": msg("안개 너머 온실에 길이 숨어 있어요. 얼음을 걷어내고 잠든 씨앗에게 두 번째 편지를 전해주세요."),
  "ending": msg("얼음 아래에서 새싹이 고개를 내밀었어요. 두리가 웃습니다. “늦은 편지도 봄을 데려오네!”"),
  "levels": [
    {
      "id": 6,
      "name": msg("안개 입구"),
      "subtitle": msg("두리: “온실 문에 얼음이 붙었어!”"),
      "color": 1,
      "target": 18,
      "moves": 16,
      "ice": [
        8,
        9
      ]
    },
    {
      "id": 7,
      "name": msg("얼어붙은 문"),
      "subtitle": msg("모아: “얼음이 있는 자리에서 맞춰보자.”"),
      "color": 2,
      "target": 20,
      "moves": 17,
      "ice": [
        14,
        15,
        20,
        21
      ]
    },
    {
      "id": 8,
      "name": msg("온실의 숨결"),
      "subtitle": msg("유리 너머 작은 잎들이 빛을 기다립니다."),
      "color": 3,
      "target": 22,
      "moves": 18,
      "ice": [
        7,
        10,
        25,
        28
      ]
    },
    {
      "id": 9,
      "name": msg("새싹의 자리"),
      "subtitle": msg("두리: “번개로 여러 얼음을 깨보면 어때?”"),
      "color": 0,
      "target": 24,
      "moves": 18,
      "ice": [
        8,
        9,
        14,
        15,
        20,
        21
      ]
    },
    {
      "id": 10,
      "name": msg("봄을 부르는 종"),
      "subtitle": msg("온실 한가운데 오래된 종이 보입니다."),
      "color": 1,
      "target": 27,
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
    }
  ]
};
