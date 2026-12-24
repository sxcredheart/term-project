import test from 'node:test';
import assert from 'node:assert/strict';
import { dishes } from '../src/dishes.js';
import { recommend } from '../src/recommend.js';
import { classify } from '../src/weather.js';

const base = {
  budget: 12000, people: 1, maxSpicy: 3, mood: 'comfort', weather: 'cold', category: '',
  exclude: new Set(), favorites: new Set(), recent: new Set(),
};
const all = (o) => recommend(dishes, { ...base, ...o }, { count: 100, random: () => 0 });

test('메뉴 slug는 중복되지 않는다', () => {
  assert.equal(new Set(dishes.map((d) => d.slug)).size, dishes.length);
});
test('예산, 인원, 맵기, 분류 조건을 지킨다', () => {
  for (const { dish } of all({ maxSpicy: 1 }).items) {
    assert.ok(dish.price <= 12000 && dish.minPeople <= 1 && dish.spicy <= 1);
  }
  assert.ok(all({ category: '일식' }).items.every((i) => i.dish.category === '일식'));
});
test('기분과 날씨가 모두 맞는 메뉴가 먼저 나온다', () => {
  const [first] = all().items;
  assert.ok(first.dish.moods.includes('comfort') && first.dish.weather.includes('cold'));
});
test('찜한 메뉴는 올라가고 최근 먹은 메뉴는 내려간다', () => {
  assert.equal(all({ favorites: new Set(['udon']) }).items[0].dish.slug, 'udon');
  const score = (o) => all(o).items.find((i) => i.dish.slug === 'udon').score;
  assert.ok(score({ recent: new Set(['udon']) }) < score());
});
test('다시 추천할 때 본 메뉴를 빼고, 다 보면 처음부터 시작한다', () => {
  assert.ok(!all({ exclude: new Set(['udon']) }).items.some((i) => i.dish.slug === 'udon'));
  const seen = new Set(dishes.map((d) => d.slug));
  assert.equal(all({ exclude: seen }).restarted, true);
});
test('조건에 맞는 메뉴가 없으면 빈 목록을 준다', () => {
  assert.deepEqual(all({ budget: 1000 }).items, []);
});
test('날씨 코드를 분류한다', () => {
  assert.equal(classify(30, 0), 'hot');
  assert.equal(classify(-3, 3), 'cold');
  assert.equal(classify(18, 1), 'mild');
  assert.equal(classify(2, 71), 'rain');
});
