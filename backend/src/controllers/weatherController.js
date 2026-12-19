const CITY_MAP = {
  Mysore: { lat: 12.2958, lon: 76.6394, name: 'Mysore', temp: '28°C', humidity: '55%', condition: 'Sunny', icon: '☀️' },
  NewDelhi: { lat: 28.6139, lon: 77.2090, name: 'New Delhi', temp: '38°C', humidity: '45%', condition: 'Sunny', icon: '☀️' },
  'New Delhi': { lat: 28.6139, lon: 77.2090, name: 'New Delhi', temp: '38°C', humidity: '45%', condition: 'Sunny', icon: '☀️' },
  Mumbai: { lat: 19.0760, lon: 72.8777, name: 'Mumbai', temp: '32°C', humidity: '82%', condition: 'Humid', icon: '⛅' },
  Bengaluru: { lat: 12.9716, lon: 77.5946, name: 'Bengaluru', temp: '26°C', humidity: '60%', condition: 'Pleasant', icon: '🍃' },
  Kolkata: { lat: 22.5726, lon: 88.3639, name: 'Kolkata', temp: '34°C', humidity: '78%', condition: 'Partly Cloudy', icon: '🌥️' },
  Chennai: { lat: 13.0827, lon: 80.2707, name: 'Chennai', temp: '36°C', humidity: '72%', condition: 'Hot', icon: '☀️' }
};

const WEATHER_CODE_MAP = {
  0: ['Sunny', '☀️'],
  1: ['Partly Cloudy', '⛅'],
  2: ['Partly Cloudy', '⛅'],
  3: ['Cloudy', '☁️'],
  45: ['Foggy', '🌫️'],
  48: ['Foggy', '🌫️'],
  51: ['Drizzle', '🌧️'],
  53: ['Drizzle', '🌧️'],
  55: ['Drizzle', '🌧️'],
  61: ['Rainy', '🌧️'],
  63: ['Rainy', '🌧️'],
  65: ['Rainy', '🌧️'],
  71: ['Snowy', '❄️'],
  73: ['Snowy', '❄️'],
  75: ['Snowy', '❄️'],
  80: ['Showers', '🌧️'],
  81: ['Showers', '🌧️'],
  82: ['Showers', '🌧️'],
  95: ['Thunderstorm', '⛈️'],
  96: ['Thunderstorm', '⛈️'],
  99: ['Thunderstorm', '⛈️']
};

async function getWeather(req, res) {
  const requestedCity = (req.query.city || 'Mysore').trim().toLowerCase();
  const matchedKey = Object.keys(CITY_MAP).find((k) => k.toLowerCase() === requestedCity) || 'Mysore';
  const info = CITY_MAP[matchedKey];

  const url = `https://api.open-meteo.com/v1/forecast?latitude=${info.lat}&longitude=${info.lon}&current=temperature_2m,relative_humidity_2m,weather_code`;

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 4000);
    const response = await fetch(url, {
      headers: { 'User-Agent': 'Vidyasetu Weather Client' },
      signal: controller.signal
    });
    clearTimeout(timeout);

    if (response.ok) {
      const data = await response.json();
      const current = data.current || {};
      const tempVal = current.temperature_2m;
      const humidityVal = current.relative_humidity_2m;
      const code = current.weather_code ?? 0;
      const [condition, icon] = WEATHER_CODE_MAP[code] || ['Clear', '☀️'];

      if (tempVal !== undefined && tempVal !== null) {
        return res.json({
          success: true,
          location: info.name,
          temperature: `${Math.round(tempVal)}°C`,
          humidity: humidityVal !== undefined && humidityVal !== null ? `${humidityVal}%` : info.humidity,
          condition,
          icon,
          source: 'api'
        });
      }
    }
  } catch (err) {
    console.warn(`Weather API request failed, using mock fallback: ${err.message}`);
  }

  return res.json({
    success: true,
    location: info.name,
    temperature: info.temp,
    humidity: info.humidity,
    condition: info.condition,
    icon: info.icon,
    source: 'fallback'
  });
}

module.exports = { getWeather };
