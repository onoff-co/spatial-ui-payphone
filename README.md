# PAYPHONE

공간형 기기 쇼룸입니다. 콘셉트 PC, 노트북, 태블릿을 둘러보고 사양과 용도를 비교할 수 있습니다. 표시된 모델과 사양은 전시용 콘셉트 자료이며 실제 판매 상품 정보가 아닙니다.

## 페이지

- `/`, `/showroom` — 공간형 전시와 제품 탐색
- `/pcs`, `/laptops`, `/tablets` — 유형별 제품 목록과 필터
- `/products/:slug` — 제품별 이미지 전환, 상세 설명, 구성과 사양
- `/search`, `/recommend` — 검색과 조건별 추천
- `/wishlist`, `/compare` — 관심 상품과 사양 비교
- `/cart` — 제품 구성별 수량 변경과 삭제
- `/login`, `/register` — 아이디·비밀번호 입력 및 이 브라우저의 계정 관리

가격, 재고, 주문, 결제 및 관리 화면은 공개 사이트에서 제공하지 않습니다. 회원가입은 아이디와 비밀번호를 이 브라우저에서만 검증합니다. 비밀번호 원문 대신 무작위 솔트와 PBKDF2 검증값을 저장하며, 서버 인증이나 다른 기기와의 계정 동기화는 없습니다. 브라우저 데이터를 지우면 계정도 사라집니다. 검색어, 관심 상품, 장바구니, 비교 목록, 모션 설정도 현재 브라우저에 저장됩니다.

## 실행

Node.js 22.18 이상이 필요합니다.

```powershell
npm.cmd ci
npm.cmd run dev
npm.cmd test
npm.cmd run build
```

GitHub Pages는 `main` 푸시 시 `.github/workflows/pages.yml`에서 빌드하고 배포합니다. 공개 주소는 <https://onoff-co.github.io/spatial-ui-payphone/>입니다.

React, Vite, TypeScript, Vanilla CSS를 사용합니다. 공간 장면은 Three.js와 GSAP으로 구성하며, 3D를 사용할 수 없는 환경에서는 제품 이미지를 표시합니다.

제품 상세의 보조 이미지는 기존 콘셉트 이미지와 기존 대표 이미지를 참고해 생성한 콘셉트 컷을 사용합니다. 실물 사진이나 제조사 제공 자료가 아닙니다.
