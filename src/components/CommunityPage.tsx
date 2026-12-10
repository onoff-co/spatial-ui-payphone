import { useState } from 'react'
import { communityCategories, findCommunityQuestions } from '../communityData'
import type { CommunityCategory } from '../communityData'
import './community.css'

export function CommunityPage() {
  const [category, setCategory] = useState<(typeof communityCategories)[number]>('전체')
  const [query, setQuery] = useState('')
  const questions = findCommunityQuestions(category, query)

  return <section className="container inner-page community-page">
    <div className="page-intro"><div><h1 id="page-title" tabIndex={-1}>커뮤니티</h1></div></div>
    <div className="community-layout">
      <aside className="community-filters" aria-label="질문 분류">
        <label htmlFor="community-search">질문 검색</label>
        <input id="community-search" type="search" value={query} onChange={(event) => setQuery(event.target.value)} />
        <div className="community-categories" role="group" aria-label="Q&A 분류">
          {communityCategories.map((item) => <button key={item} type="button" aria-pressed={category === item}
            onClick={() => setCategory(item)}>
            <span>{item}</span><span>{item === '전체' ? findCommunityQuestions('전체', '').length : findCommunityQuestions(item as CommunityCategory, '').length}</span>
          </button>)}
        </div>
      </aside>
      <div className="community-content">
        <div className="community-results-heading"><h2>Q&amp;A</h2><span role="status">{questions.length}개</span></div>
        {questions.length > 0 ? <div className="community-questions">
          {questions.map(({ id, category: group, question, answer }) => <details key={id}>
            <summary><span className="community-question-category">{group}</span><span>{question}</span></summary>
            <div className="community-answer"><p>{answer}</p></div>
          </details>)}
        </div> : <div className="empty-state" role="status">
          <p>일치하는 질문이 없습니다.</p>
          <button className="text-link" type="button" onClick={() => { setQuery(''); setCategory('전체') }}>전체 질문 보기</button>
        </div>}
      </div>
    </div>
  </section>
}
