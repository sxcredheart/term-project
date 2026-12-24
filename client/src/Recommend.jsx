import { useEffect, useRef, useState } from 'react';
import { api } from './api.js';
import { CATEGORIES, Choices, Ticket, won } from './ui.jsx';

const MOODS = [['comfort', '위로가 필요해'], ['stress', '스트레스 받아'], ['light', '가볍게'], ['hearty', '든든하게'], ['celebrate', '기분 내고 싶어']];
const WEATHERS = [['hot', '더움'], ['mild', '선선함'], ['cold', '추움'], ['rain', '비·눈']];
const SPICY = [[0, '못 먹어요'], [1, '조금'], [2, '잘 먹어요'], [3, '아주 매워도 OK']];

export default function Recommend({ favorites, onFavorite, onDecide, onError }) {
  const [form, setForm] = useState({ budget: 12000, people: 1, mood: 'comfort', weather: 'mild', maxSpicy: 2, category: '' });
  const [weatherNote, setWeatherNote] = useState('서울 날씨를 확인하는 중이에요');
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const seen = useRef([]);
  const weatherTouched = useRef(false);
  const heading = useRef(null);

  // 조건이 바뀌면 이미 본 메뉴 목록도 초기화한다.
  const set = (key) => (value) => {
    if (key === 'weather') weatherTouched.current = true;
    seen.current = [];
    setForm((f) => ({ ...f, [key]: value }));
  };

  useEffect(() => {
    api.weather().then((w) => {
      setWeatherNote(`지금 ${w.city} ${Math.round(w.temperature)}°C (Open-Meteo)`);
      if (!weatherTouched.current) setForm((f) => ({ ...f, weather: w.type }));
    }).catch(() => setWeatherNote('날씨를 불러오지 못했어요. 직접 골라 주세요.'));
  }, []);

  useEffect(() => {
    if (result) heading.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [result]);

  async function submit(e) {
    e?.preventDefault();
    setBusy(true);
    try {
      const data = await api.recommend({ ...form, exclude: seen.current });
      const slugs = data.items.map((i) => i.dish.slug);
      seen.current = data.restarted ? slugs : [...seen.current, ...slugs];
      setResult(data);
    } catch (err) {
      onError(err);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="split">
      <form className="order" onSubmit={submit}>
        <h2>주문서</h2>
        <fieldset>
          <legend>1인 예산</legend>
          <div className="budget">
            <input type="range" min="4000" max="30000" step="1000" value={form.budget} aria-label="1인 예산"
              aria-valuetext={won(form.budget)} onChange={(e) => set('budget')(Number(e.target.value))} />
            <output>{won(form.budget)}</output>
          </div>
        </fieldset>
        <fieldset>
          <legend>인원</legend>
          <div className="stepper">
            <button type="button" aria-label="인원 줄이기" disabled={form.people <= 1} onClick={() => set('people')(form.people - 1)}>−</button>
            <output>{form.people}명</output>
            <button type="button" aria-label="인원 늘리기" disabled={form.people >= 10} onClick={() => set('people')(form.people + 1)}>+</button>
          </div>
        </fieldset>
        <Choices legend="오늘 기분" name="mood" options={MOODS} value={form.mood} onChange={set('mood')} />
        <Choices legend="날씨" name="weather" options={WEATHERS} value={form.weather} onChange={set('weather')} note={weatherNote} />
        <Choices legend="매운 음식" name="spicy" options={SPICY} value={form.maxSpicy} onChange={set('maxSpicy')} />
        <Choices legend="종류" name="category" options={[['', '전체'], ...CATEGORIES.map((c) => [c, c])]} value={form.category} onChange={set('category')} />
        <button className="primary" disabled={busy}>{busy ? '고르는 중…' : '메뉴 추천받기'}</button>
      </form>

      <section className="results" aria-live="polite">
        {!result && (
          <div className="empty">
            <p className="big">주문서를 채우면<br />식권 세 장을 뽑아 드려요</p>
            <p>고른 조건과 찜, 최근에 먹은 메뉴까지 살펴서 추천해요.</p>
          </div>
        )}
        {result && (
          <>
            <div className="results-head" ref={heading}>
              <h2>{result.items.length ? '오늘의 추천' : '맞는 메뉴가 없어요'}</h2>
              {result.total > 3 && <button type="button" className="secondary" disabled={busy} onClick={submit}>다른 메뉴 보기</button>}
            </div>
            <p className="note">
              {result.items.length === 0
                ? '예산을 올리거나 맵기, 종류 조건을 넓혀 보세요.'
                : result.restarted
                  ? '조건에 맞는 메뉴를 모두 봤어요. 처음부터 다시 보여 드려요.'
                  : `조건에 맞는 메뉴 ${result.total}개 중에서 골랐어요.`}
            </p>
            {result.items.map(({ dish, reasons }) => (
              <Ticket key={dish.slug} dish={dish} reasons={reasons} favorite={favorites.has(dish.slug)} onFavorite={onFavorite}>
                <button type="button" className="decide" onClick={() => onDecide(dish)}>이걸로 결정</button>
              </Ticket>
            ))}
          </>
        )}
      </section>
    </div>
  );
}
