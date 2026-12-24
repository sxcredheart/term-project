// Open-Meteo(무료, API 키 불필요)에서 서울의 현재 날씨를 가져온다. 10분 동안 캐시한다.
const URL = 'https://api.open-meteo.com/v1/forecast?latitude=37.5665&longitude=126.978&current=temperature_2m,weather_code&timezone=Asia%2FSeoul';
let cache = null;

export function classify(temperature, code) {
  if (code >= 51) return 'rain'; // WMO 코드 51 이상: 이슬비, 비, 눈, 소나기, 뇌우
  if (temperature >= 25) return 'hot';
  if (temperature <= 10) return 'cold';
  return 'mild';
}

export async function getWeather() {
  if (cache && Date.now() - cache.at < 10 * 60 * 1000) return cache.value;
  const res = await fetch(URL, { signal: AbortSignal.timeout(5000) });
  if (!res.ok) throw new Error(`Open-Meteo ${res.status}`);
  const { current } = await res.json();
  if (typeof current?.temperature_2m !== 'number') throw new Error('Open-Meteo: unexpected response');
  const value = {
    city: '서울',
    temperature: current.temperature_2m,
    type: classify(current.temperature_2m, current.weather_code),
  };
  cache = { at: Date.now(), value };
  return value;
}
