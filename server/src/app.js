import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { Dish, Favorite, History } from './models.js';
import { recommend, MOODS, WEATHERS } from './recommend.js';
import { getWeather } from './weather.js';

const dist = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../client/dist');
const CATEGORIES = ['한식', '중식', '일식', '양식', '분식', '아시안'];
const DAY = 24 * 60 * 60 * 1000;

const bad = (message) => Object.assign(new Error(message), { status: 400 });
const text = (v) => (typeof v === 'string' ? v.trim() : '');
const integer = (v, min, max, name) => {
  const n = Number(v);
  if (!Number.isInteger(n) || n < min || n > max) throw bad(`${name} 값이 올바르지 않습니다.`);
  return n;
};
const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// 로그인 대신 브라우저마다 만든 임의의 ID로 사용자를 구분한다.
function user(req, res, next) {
  const id = req.get('x-user-id') ?? '';
  if (!/^[\w-]{8,64}$/.test(id)) throw bad('사용자 ID가 없습니다.');
  req.userId = id;
  next();
}

async function findDish(slug) {
  const dish = await Dish.findOne({ slug: text(slug) }).lean();
  if (!dish) throw Object.assign(new Error('메뉴를 찾을 수 없습니다.'), { status: 404 });
  return dish;
}

// 찜/기록 목록에 메뉴 정보를 합친다.
async function withDishes(rows) {
  const found = await Dish.find({ slug: { $in: rows.map((r) => r.slug) } }).lean();
  const bySlug = new Map(found.map((d) => [d.slug, d]));
  return rows.filter((r) => bySlug.has(r.slug))
    .map((r) => ({ id: r._id, createdAt: r.createdAt, dish: bySlug.get(r.slug) }));
}

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '20kb' }));

const api = express.Router();

api.get('/health', (req, res) => res.json({ ok: true }));

api.get('/weather', async (req, res) => {
  try {
    res.json(await getWeather());
  } catch (err) {
    console.warn('날씨 조회 실패:', err.message);
    res.status(503).json({ error: '날씨를 불러오지 못했습니다. 직접 선택해 주세요.' });
  }
});

api.get('/dishes', async (req, res) => {
  const filter = {};
  const q = text(req.query.q).slice(0, 50);
  const category = text(req.query.category);
  if (q) {
    const re = new RegExp(escapeRegex(q), 'i');
    filter.$or = [{ name: re }, { description: re }];
  }
  if (CATEGORIES.includes(category)) filter.category = category;
  if (req.query.maxPrice) filter.price = { $lte: integer(req.query.maxPrice, 0, 1000000, '가격') };
  const sort = { cheap: { price: 1, name: 1 }, expensive: { price: -1, name: 1 } }[req.query.sort] ?? { name: 1 };
  res.json(await Dish.find(filter).sort(sort).lean());
});

api.post('/recommend', user, async (req, res) => {
  const b = req.body ?? {};
  if (!Object.hasOwn(MOODS, b.mood)) throw bad('기분을 선택해 주세요.');
  if (!Object.hasOwn(WEATHERS, b.weather)) throw bad('날씨를 선택해 주세요.');
  if (b.category && !CATEGORIES.includes(b.category)) throw bad('분류 값이 올바르지 않습니다.');
  const options = {
    budget: integer(b.budget, 1000, 1000000, '예산'),
    people: integer(b.people, 1, 10, '인원'),
    maxSpicy: integer(b.maxSpicy ?? 3, 0, 3, '맵기'),
    mood: b.mood,
    weather: b.weather,
    category: b.category || '',
    exclude: new Set(Array.isArray(b.exclude) ? b.exclude.slice(0, 200).map(String) : []),
  };
  const [dishes, favorites, recent] = await Promise.all([
    Dish.find().lean(),
    Favorite.find({ userId: req.userId }).lean(),
    History.find({ userId: req.userId, createdAt: { $gte: new Date(Date.now() - 3 * DAY) } }).lean(),
  ]);
  options.favorites = new Set(favorites.map((f) => f.slug));
  options.recent = new Set(recent.map((h) => h.slug));
  res.json(recommend(dishes, options));
});

api.get('/favorites', user, async (req, res) => {
  res.json(await withDishes(await Favorite.find({ userId: req.userId }).sort({ createdAt: -1 }).lean()));
});
api.put('/favorites/:slug', user, async (req, res) => {
  const { slug } = await findDish(req.params.slug);
  const key = { userId: req.userId, slug };
  await Favorite.updateOne(key, { $setOnInsert: key }, { upsert: true });
  res.status(204).end();
});
api.delete('/favorites/:slug', user, async (req, res) => {
  await Favorite.deleteOne({ userId: req.userId, slug: req.params.slug });
  res.status(204).end();
});

api.get('/history', user, async (req, res) => {
  res.json(await withDishes(await History.find({ userId: req.userId }).sort({ createdAt: -1 }).limit(50).lean()));
});
api.post('/history', user, async (req, res) => {
  const { slug } = await findDish(req.body?.slug);
  const row = await History.create({ userId: req.userId, slug });
  res.status(201).json({ id: row._id });
});
api.delete('/history/:id', user, async (req, res) => {
  if (!/^[a-f\d]{24}$/i.test(req.params.id)) throw bad('기록 ID가 올바르지 않습니다.');
  await History.deleteOne({ _id: req.params.id, userId: req.userId });
  res.status(204).end();
});

api.use((req, res) => res.status(404).json({ error: '없는 API입니다.' }));
app.use('/api', api);

// 빌드된 React 앱을 같은 서버에서 제공한다.
app.use(express.static(dist));
app.get('/{*path}', (req, res) => res.sendFile(path.join(dist, 'index.html')));

app.use((err, req, res, next) => {
  const status = err.status ?? 500;
  if (status >= 500) console.error(err);
  res.status(status).json({ error: status >= 500 ? '서버 오류가 발생했습니다.' : err.message });
});

export default app;
