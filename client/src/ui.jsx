export const won = (n) => `${n.toLocaleString('ko-KR')}원`;
export const CATEGORIES = ['한식', '중식', '일식', '양식', '분식', '아시안'];
const SPICY = ['안 매움', '조금 매움', '매움', '아주 매움'];

export function Choices({ legend, name, options, value, onChange, note }) {
  return (
    <fieldset>
      <legend>{legend}</legend>
      <div className="choices">
        {options.map(([v, label]) => (
          <label key={v}>
            <input type="radio" name={name} checked={value === v} onChange={() => onChange(v)} />
            <span>{label}</span>
          </label>
        ))}
      </div>
      {note && <p className="note">{note}</p>}
    </fieldset>
  );
}

// 식권 모양의 메뉴 카드
export function Ticket({ dish, reasons, favorite, onFavorite, children }) {
  return (
    <article className="ticket">
      <div className="stub">
        <span className="emoji" aria-hidden="true">{dish.emoji}</span>
        <span>{dish.category}</span>
      </div>
      <div className="body">
        <div className="title">
          <h3>{dish.name}</h3>
          <button type="button" className="heart" aria-pressed={favorite}
            aria-label={`${dish.name} 찜하기`} onClick={() => onFavorite(dish)}>
            {favorite ? '♥' : '♡'}
          </button>
        </div>
        <p className="meta"><strong>{won(dish.price)}</strong> · {SPICY[dish.spicy]}</p>
        <p className="desc">{dish.description}</p>
        {reasons && <ul className="reasons">{reasons.map((r) => <li key={r}>{r}</li>)}</ul>}
        {children}
      </div>
    </article>
  );
}
