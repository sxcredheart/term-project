// 추천 알고리즘: 조건에 맞지 않는 메뉴를 먼저 제외하고, 남은 메뉴에 점수를 매긴다.
export const MOODS = { comfort: '위로가 필요한', stress: '스트레스 받은', light: '가볍게 먹고 싶은', hearty: '든든하게 먹고 싶은', celebrate: '기분 내고 싶은' };
export const WEATHERS = { hot: '더운', mild: '선선한', cold: '추운', rain: '비나 눈이 오는' };

export function scoreDish(dish, { budget, people, mood, weather, favorites, recent }) {
  let score = 0;
  const reasons = [];
  if (dish.moods.includes(mood)) {
    score += 4;
    reasons.push(`${MOODS[mood]} 날에 어울려요`);
  }
  if (dish.weather.includes(weather)) {
    score += 3;
    reasons.push(`${WEATHERS[weather]} 날씨에 잘 맞아요`);
  }
  if (favorites.has(dish.slug)) {
    score += 2;
    reasons.push('찜해 둔 메뉴예요');
  }
  if (people >= 2 && dish.minPeople >= 2) {
    score += 1;
    reasons.push('함께 나눠 먹기 좋아요');
  }
  if (recent.has(dish.slug)) {
    score -= 5;
    reasons.push('최근 3일 안에 먹었어요');
  }
  const left = budget - dish.price;
  reasons.push(left > 0 ? `예산에서 ${left.toLocaleString('ko-KR')}원이 남아요` : '예산에 딱 맞아요');
  return { score, reasons };
}

export function recommend(dishes, options, { count = 3, random = Math.random } = {}) {
  const { budget, people, maxSpicy, category, exclude } = options;
  const candidates = dishes.filter((d) =>
    d.price <= budget
    && people >= d.minPeople && people <= d.maxPeople
    && d.spicy <= maxSpicy
    && (!category || d.category === category));

  // 이미 보여 준 메뉴는 빼되, 남은 메뉴가 없으면 처음부터 다시 추천한다.
  const fresh = candidates.filter((d) => !exclude.has(d.slug));
  const restarted = fresh.length === 0 && candidates.length > 0;

  const items = (restarted ? candidates : fresh)
    .map((dish) => ({ dish, ...scoreDish(dish, options), tie: random() }))
    .sort((a, b) => b.score - a.score || a.tie - b.tie) // 동점이면 무작위
    .slice(0, count)
    .map(({ dish, score, reasons }) => ({ dish, score, reasons }));

  return { items, total: candidates.length, restarted };
}
