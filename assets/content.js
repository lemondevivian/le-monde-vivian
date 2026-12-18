// 사이트에 들어갈 사실을 모아 둔 파일. 실제로 정해진 것만 적는다. 비어 있으면 화면에 "준비 중"으로 보인다.
window.SITE = {
  mallUrl: '',        // 자사몰 주소 (https://...)
  instagramUrl: '',   // 인스타그램 주소
  kakaoUrl: '',       // 카카오톡 채널 주소
  heroImage: '',      // 첫 화면 비비안 화보 (예: /assets/vivian-hero.jpg)
  worldImage: '',     // 비비안의 세계 화보
  vivianStory: [],    // 비비안의 이야기. 문단마다 하나씩
  perfumes: [],       // { name, feeling, notes, price, size, image, url }
  perfumerStory: [],  // 조향사와 브랜드 이야기. 문단마다 하나씩
  exhibitions: [],    // { name, date, place }
  stores: [],         // { name, place, url, scent } scent: 시향 안내
  reviews: [],        // { text, from } 실제로 받은 후기만
};
