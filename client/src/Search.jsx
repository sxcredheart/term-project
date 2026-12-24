import { useEffect, useState } from 'react';
import { api } from './api.js';
import { CATEGORIES, Ticket } from './ui.jsx';

export default function Search({ favorites, onFavorite, onDecide, onError }) {
  const [filter, setFilter] = useState({ q: '', category: '', maxPrice: '', sort: 'name' });
  const [dishes, setDishes] = useState(null);
  const set = (key) => (e) => setFilter((f) => ({ ...f, [key]: e.target.value }));

  // 입력이 멈춘 뒤 0.25초가 지나면 비동기로 검색한다.
  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      api.dishes(filter).then((d) => active && setDishes(d)).catch((err) => active && onError(err));
    }, 250);
    return () => { active = false; clearTimeout(timer); };
  }, [filter, onError]);

  return (
    <section>
      <h2>메뉴 찾기</h2>
      <div className="filters">
        <label className="grow">검색어<input type="search" value={filter.q} onChange={set('q')} placeholder="예: 국물, 냉면" /></label>
        <label>종류<select value={filter.category} onChange={set('category')}><option value="">전체</option>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></label>
        <label>가격<select value={filter.maxPrice} onChange={set('maxPrice')}><option value="">전체</option>{[7000, 10000, 15000].map((p) => <option key={p} value={p}>{p.toLocaleString()}원 이하</option>)}</select></label>
        <label>정렬<select value={filter.sort} onChange={set('sort')}><option value="name">이름순</option><option value="cheap">낮은 가격순</option><option value="expensive">높은 가격순</option></select></label>
      </div>
      {dishes && <p className="note" aria-live="polite">{dishes.length ? `메뉴 ${dishes.length}개` : '찾는 메뉴가 없어요. 다른 검색어를 입력해 보세요.'}</p>}
      <div className="grid">
        {dishes?.map((dish) => (
          <Ticket key={dish.slug} dish={dish} favorite={favorites.has(dish.slug)} onFavorite={onFavorite}>
            <button type="button" className="decide" onClick={() => onDecide(dish)}>이걸로 결정</button>
          </Ticket>
        ))}
      </div>
    </section>
  );
}
