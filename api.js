// 브라우저마다 임의의 사용자 ID를 만들어 찜과 기록을 구분한다.
function getUserId() {
  const make = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('');
  try {
    let id = localStorage.getItem('userId');
    if (!id) {
      id = make();
      localStorage.setItem('userId', id);
    }
    return id;
  } catch {
    return make();
  }
}
const userId = getUserId();

async function request(path, { method = 'GET', body } = {}) {
  let res;
  try {
    res = await fetch(`/api${path}`, {
      method,
      headers: { 'x-user-id': userId, ...(body && { 'Content-Type': 'application/json' }) },
      body: body && JSON.stringify(body),
    });
  } catch {
    throw new Error('서버에 연결하지 못했습니다. 잠시 후 다시 시도해 주세요.');
  }
  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? '요청을 처리하지 못했습니다.');
  return data;
}

// 무료 호스팅은 IP를 여러 서비스가 함께 써서 Open-Meteo 요청이 제한될 수 있다.
// 서버가 날씨를 가져오지 못하면 브라우저에서 직접 요청한다.
const WEATHER_URL = 'https://api.open-meteo.com/v1/forecast?latitude=37.5665&longitude=126.978&current=temperature_2m,weather_code&timezone=Asia%2FSeoul';

// server/src/weather.js의 classify와 같은 기준
function classifyWeather(temperature, code) {
  if (code >= 51) return 'rain';
  if (temperature >= 25) return 'hot';
  if (temperature <= 10) return 'cold';
  return 'mild';
}

async function weatherFromBrowser() {
  const res = await fetch(WEATHER_URL);
  if (!res.ok) throw new Error('날씨를 불러오지 못했습니다.');
  const { current } = await res.json();
  if (typeof current?.temperature_2m !== 'number') throw new Error('날씨를 불러오지 못했습니다.');
  return {
    city: '서울',
    temperature: current.temperature_2m,
    type: classifyWeather(current.temperature_2m, current.weather_code),
  };
}

export const api = {
  weather: () => request('/weather').catch(weatherFromBrowser),
  recommend: (body) => request('/recommend', { method: 'POST', body }),
  dishes: (params) => request(`/dishes?${new URLSearchParams(params)}`),
  favorites: () => request('/favorites'),
  setFavorite: (slug, on) => request(`/favorites/${slug}`, { method: on ? 'PUT' : 'DELETE' }),
  history: () => request('/history'),
  addHistory: (slug) => request('/history', { method: 'POST', body: { slug } }),
  removeHistory: (id) => request(`/history/${id}`, { method: 'DELETE' }),
};
