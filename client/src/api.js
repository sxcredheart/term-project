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

export const api = {
  weather: () => request('/weather'),
  recommend: (body) => request('/recommend', { method: 'POST', body }),
  dishes: (params) => request(`/dishes?${new URLSearchParams(params)}`),
  favorites: () => request('/favorites'),
  setFavorite: (slug, on) => request(`/favorites/${slug}`, { method: on ? 'PUT' : 'DELETE' }),
  history: () => request('/history'),
  addHistory: (slug) => request('/history', { method: 'POST', body: { slug } }),
  removeHistory: (id) => request(`/history/${id}`, { method: 'DELETE' }),
};
