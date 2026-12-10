export const communityCategories = ['전체', '상품 탐색', '상세·비교', '쇼룸', '장바구니', '계정·이용'] as const

export type CommunityCategory = Exclude<(typeof communityCategories)[number], '전체'>

export interface CommunityQuestion {
  id: string
  category: CommunityCategory
  question: string
  answer: string
}

export const communityQuestions: readonly CommunityQuestion[] = [
  {
    id: 'browse-category', category: '상품 탐색', question: '제품은 유형별로 어떻게 찾나요?',
    answer: '상단 메뉴에서 PC, 노트북, 태블릿 중 원하는 유형을 선택하세요. 각 목록에서 제품 이미지와 주요 사양을 함께 볼 수 있습니다.',
  },
  {
    id: 'search-model', category: '상품 탐색', question: '모델명으로 제품을 검색할 수 있나요?',
    answer: '상단 검색 메뉴에서 모델명을 입력하면 일치하는 제품을 찾을 수 있습니다. 검색 결과에서 유형과 용도도 선택할 수 있습니다.',
  },
  {
    id: 'filter-use', category: '상품 탐색', question: '용도에 맞는 제품만 볼 수 있나요?',
    answer: '제품 목록의 상품 검색·필터에서 용도를 선택하세요. 조건에 맞는 제품만 목록에 남습니다.',
  },
  {
    id: 'recommend', category: '상품 탐색', question: '어떤 제품을 골라야 할지 모르겠어요.',
    answer: '맞춤 추천에서 기기 유형과 사용 목적을 선택해 보세요. 필요하면 화면, 사양, 기능 조건을 더해 결과를 좁힐 수 있습니다.',
  },
  {
    id: 'clear-filter', category: '상품 탐색', question: '적용한 검색 조건을 한 번에 지우려면 어떻게 하나요?',
    answer: '제품 목록이나 맞춤 추천의 조건 초기화를 누르면 선택한 조건을 지우고 전체 제품을 다시 볼 수 있습니다.',
  },
  {
    id: 'product-spec', category: '상세·비교', question: '제품의 자세한 사양은 어디에서 보나요?',
    answer: '상품 이미지나 제품 상세보기를 눌러 상세 페이지로 이동하세요. 화면 아래의 제품 사양에서 항목별 정보를 확인할 수 있습니다.',
  },
  {
    id: 'product-gallery', category: '상세·비교', question: '제품 이미지를 다른 각도에서 볼 수 있나요?',
    answer: '상세 페이지에서 이미지 아래의 썸네일을 선택하면 다른 이미지로 전환됩니다. 제공되는 이미지는 제품마다 다를 수 있습니다.',
  },
  {
    id: 'select-option', category: '상세·비교', question: '저장 공간은 어디에서 선택하나요?',
    answer: '제품 상세 페이지의 저장 공간 선택 메뉴에서 원하는 구성을 고를 수 있습니다.',
  },
  {
    id: 'add-compare', category: '상세·비교', question: '제품을 비교 목록에 추가하려면 어떻게 하나요?',
    answer: '상품 목록 또는 상세 페이지에서 비교를 선택하세요. 상단 비교 메뉴에서 선택한 제품의 사양을 나란히 볼 수 있습니다.',
  },
  {
    id: 'compare-limit', category: '상세·비교', question: '한 번에 몇 개의 제품을 비교할 수 있나요?',
    answer: '최대 4개까지 비교 목록에 담을 수 있습니다. 2개 이상 선택하면 공통 사양과 차이점을 확인할 수 있습니다.',
  },
  {
    id: 'open-showroom', category: '쇼룸', question: '쇼룸에서는 무엇을 볼 수 있나요?',
    answer: '쇼룸에서 제품을 공간 안에서 살펴보고, 관심 있는 모델을 선택해 상세 페이지로 이동할 수 있습니다.',
  },
  {
    id: 'showroom-detail', category: '쇼룸', question: '쇼룸에서 본 제품의 상세 정보로 이동할 수 있나요?',
    answer: '쇼룸에서 모델을 선택한 뒤 제품 상세보기로 이동하면 이미지, 구성, 주요 사양을 확인할 수 있습니다.',
  },
  {
    id: 'showroom-return', category: '쇼룸', question: '제품 상세 페이지에서 쇼룸으로 돌아가려면 어떻게 하나요?',
    answer: '쇼룸에서 제품 상세 페이지로 들어왔다면 상단의 쇼룸으로 돌아가기를 이용하세요.',
  },
  {
    id: 'add-cart', category: '장바구니', question: '제품을 장바구니에 담으려면 어떻게 하나요?',
    answer: '제품 상세 페이지에서 저장 공간을 선택하고 장바구니 담기를 누르세요. 장바구니 메뉴에서 담은 구성을 볼 수 있습니다.',
  },
  {
    id: 'cart-option', category: '장바구니', question: '같은 제품의 다른 구성을 각각 담을 수 있나요?',
    answer: '저장 공간을 달리 선택해 담으면 장바구니에서 구성별로 구분해 볼 수 있습니다.',
  },
  {
    id: 'cart-quantity', category: '장바구니', question: '장바구니에서 수량을 바꿀 수 있나요?',
    answer: '장바구니의 수량 조절 버튼으로 담은 제품 수량을 변경할 수 있습니다.',
  },
  {
    id: 'cart-remove', category: '장바구니', question: '장바구니에 담은 제품을 삭제하려면 어떻게 하나요?',
    answer: '장바구니에서 해당 구성의 삭제 버튼을 누르면 목록에서 제거됩니다.',
  },
  {
    id: 'save-product', category: '계정·이용', question: '나중에 다시 볼 제품을 저장할 수 있나요?',
    answer: '상품 목록이나 상세 페이지에서 관심 상품을 선택하세요. 상단 관심 상품 메뉴에서 저장한 제품을 다시 볼 수 있습니다.',
  },
  {
    id: 'sign-in', category: '계정·이용', question: '로그인은 어디에서 하나요?',
    answer: '상단 로그인 메뉴에서 아이디와 비밀번호를 입력할 수 있습니다. 계정이 없다면 회원가입 메뉴를 이용하세요.',
  },
  {
    id: 'mobile-menu', category: '계정·이용', question: '휴대전화에서 메뉴는 어디에 있나요?',
    answer: '화면 오른쪽 위의 메뉴 버튼을 누르면 제품 유형, 맞춤 추천, 비교, 장바구니 등 주요 메뉴가 열립니다.',
  },
]

export function findCommunityQuestions(category: (typeof communityCategories)[number], query: string) {
  const term = query.trim().toLocaleLowerCase('ko-KR')
  return communityQuestions.filter((item) =>
    (category === '전체' || item.category === category)
    && (!term || `${item.question} ${item.answer}`.toLocaleLowerCase('ko-KR').includes(term)))
}
