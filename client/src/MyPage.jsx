import { useEffect, useState } from 'react';
import { api } from './api.js';
import { Ticket, won } from './ui.jsx';

const when = new Intl.DateTimeFormat('ko-KR', { month: 'long', day: 'numeric', weekday: 'short', hour: 'numeric', minute: '2-digit' });

export default function MyPage({ favorites, onFavorite, onError }) {
  const [history, setHistory] = useState(null);
  useEffect(() => { api.history().then(setHistory).catch(onError); }, [onError]);

  async function remove(id) {
    try {
      await api.removeHistory(id);
      setHistory((h) => h.filter((x) => x.id !== id));
    } catch (err) {
      onError(err);
    }
  }

  return (
    <>
      <section>
        <h2>찜한 메뉴</h2>
        {favorites.size === 0 && <p className="note">아직 없어요. 메뉴의 ♡를 누르면 여기에 모이고, 추천에도 반영돼요.</p>}
        <div className="grid">
          {[...favorites.values()].map((dish) => <Ticket key={dish.slug} dish={dish} favorite onFavorite={onFavorite} />)}
        </div>
      </section>
      <section>
        <h2>먹은 기록</h2>
        {history?.length === 0 && <p className="note">‘이걸로 결정’을 누르면 기록돼요. 최근 3일 안에 먹은 메뉴는 추천 순위가 내려가요.</p>}
        <ul className="history">
          {history?.map(({ id, createdAt, dish }) => (
            <li key={id}>
              <span aria-hidden="true">{dish.emoji}</span>
              <strong>{dish.name}</strong>
              <span>{won(dish.price)}</span>
              <time dateTime={createdAt}>{when.format(new Date(createdAt))}</time>
              <button type="button" onClick={() => remove(id)} aria-label={`${dish.name} 기록 삭제`}>삭제</button>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
