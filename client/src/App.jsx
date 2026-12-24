import { useCallback, useEffect, useState } from 'react';
import { api } from './api.js';
import Recommend from './Recommend.jsx';
import Search from './Search.jsx';
import MyPage from './MyPage.jsx';

const TABS = [['recommend', '추천'], ['search', '메뉴 찾기'], ['my', '찜·기록']];

export default function App() {
  const [tab, setTab] = useState('recommend');
  const [favorites, setFavorites] = useState(new Map()); // slug -> dish
  const [toast, setToast] = useState(null);

  const onError = useCallback((err) => setToast({ text: err.message, error: true }), []);

  useEffect(() => {
    api.favorites().then((rows) => setFavorites(new Map(rows.map((r) => [r.dish.slug, r.dish])))).catch(onError);
  }, [onError]);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(null), 3000);
    return () => clearTimeout(timer);
  }, [toast]);

  async function toggleFavorite(dish) {
    const on = !favorites.has(dish.slug);
    try {
      await api.setFavorite(dish.slug, on);
      setFavorites((prev) => {
        const next = new Map(prev);
        if (on) next.set(dish.slug, dish); else next.delete(dish.slug);
        return next;
      });
    } catch (err) {
      onError(err);
    }
  }

  async function decide(dish) {
    try {
      await api.addHistory(dish.slug);
      setToast({ text: `오늘은 ${dish.name}! 기록에 남겼어요.` });
    } catch (err) {
      onError(err);
    }
  }

  const shared = { favorites, onFavorite: toggleFavorite, onDecide: decide, onError };
  return (
    <>
      <header>
        <h1>오늘 뭐 먹지?</h1>
        <nav aria-label="주요 메뉴">
          {TABS.map(([id, label]) => (
            <button key={id} type="button" aria-current={tab === id ? 'page' : undefined} onClick={() => setTab(id)}>{label}</button>
          ))}
        </nav>
      </header>
      <main>
        {/* 탭을 옮겨도 추천 결과가 남도록 숨기기만 한다. */}
        <div hidden={tab !== 'recommend'}><Recommend {...shared} /></div>
        {tab === 'search' && <Search {...shared} />}
        {tab === 'my' && <MyPage {...shared} />}
      </main>
      <footer>가격은 예상 금액이며 매장마다 달라요. 날씨 정보: <a href="https://open-meteo.com/">Open-Meteo</a></footer>
      <div role="status" className={toast ? `toast ${toast.error ? 'error' : ''}` : 'toast off'}>{toast?.text}</div>
    </>
  );
}
