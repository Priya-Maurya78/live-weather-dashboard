const searchForm = document.getElementById('search-form');
const cityInput = document.getElementById('city-input');
const statusBanner = document.getElementById('status-banner');
const weatherContent = document.getElementById('weather-content');
const forecastGrid = document.getElementById('forecast-grid');

function getWeatherInfo(code) {
  const weatherMap = {
    0: { desc: 'Clear sky', icon: '☀️' },
    1: { desc: 'Mainly clear', icon: '🌤️' },
    2: { desc: 'Partly cloudy', icon: '⛅' },
    3: { desc: 'Overcast', icon: '☁️' },
    45: { desc: 'Fog', icon: '🌫️' },
    48: { desc: 'Depositing rime fog', icon: '🌫️' },
    51: { desc: 'Light drizzle', icon: '🌦️' },
    53: { desc: 'Moderate drizzle', icon: '🌦️' },
    55: { desc: 'Dense drizzle', icon: '🌧️' },
    61: { desc: 'Slight rain', icon: '🌦️' },
    63: { desc: 'Moderate rain', icon: '🌧️' },
    65: { desc: 'Heavy rain', icon: '🌧️' },
    71: { desc: 'Slight snow', icon: '🌨️' },
    73: { desc: 'Moderate snow', icon: '❄️' },
    75: { desc: 'Heavy snow', icon: '❄️' },
    80: { desc: 'Rain showers', icon: '🌦️' },
    95: { desc: 'Thunderstorm', icon: '⛈️' }
  };
  return weatherMap[code] || { desc: 'Variable weather', icon: '🌡️' };
}

function showStatus(message, type) {
  statusBanner.textContent = message;
  statusBanner.className = `status-msg ${type}`;
}

function clearStatus() {
  statusBanner.className = 'status-msg';
  statusBanner.textContent = '';
}

async function fetchWeatherDashboard(city) {
  showStatus(`Fetching weather data for "${city}"...`, 'loading');
  weatherContent.classList.remove('active');

  try {
    // 1. Fetch coordinates from Geocoding API
    const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`;
    const geoRes = await fetch(geoUrl);
    
    if (!geoRes.ok) throw new Error('Geocoding service unavailable.');
    const geoData = await geoRes.json();

    if (!geoData.results || geoData.results.length === 0) {
      throw new Error(`City "${city}" not found. Please check the spelling.`);
    }

    const { latitude, longitude, name, country } = geoData.results[0];

    // 2. Fetch current weather & 5-day forecast
    const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=6`;
    const weatherRes = await fetch(weatherUrl);

    if (!weatherRes.ok) throw new Error('Weather data could not be retrieved.');
    const weatherData = await weatherRes.json();

    clearStatus();
    renderWeather(name, country, weatherData);

  } catch (error) {
    showStatus(error.message, 'error');
  }
}

function renderWeather(city, country, data) {
  const current = data.current;
  const daily = data.daily;
  const currentInfo = getWeatherInfo(current.weather_code);

  document.getElementById('city-name').textContent = `${city}, ${country}`;
  document.getElementById('weather-desc').textContent = currentInfo.desc;
  document.getElementById('current-icon').textContent = currentInfo.icon;
  document.getElementById('current-temp').textContent = `${Math.round(current.temperature_2m)}°C`;
  document.getElementById('humidity').textContent = `Humidity: ${current.relative_humidity_2m}%`;
  document.getElementById('wind').textContent = `Wind: ${Math.round(current.wind_speed_10m)} km/h`;

  forecastGrid.innerHTML = '';

  for (let i = 1; i <= 5; i++) {
    const dateObj = new Date(daily.time[i] + 'T00:00:00');
    const dayName = dateObj.toLocaleDateString('en-US', { weekday: 'short' });
    const dayInfo = getWeatherInfo(daily.weather_code[i]);
    const maxTemp = Math.round(daily.temperature_2m_max[i]);
    const minTemp = Math.round(daily.temperature_2m_min[i]);

    const card = document.createElement('div');
    card.className = 'forecast-card';
    card.innerHTML = `
      <div class="forecast-day">${dayName}</div>
      <div class="forecast-icon" title="${dayInfo.desc}">${dayInfo.icon}</div>
      <div class="forecast-temps">
        <span class="temp-max">${maxTemp}°</span>
        <span class="temp-min">${minTemp}°</span>
      </div>
    `;
    forecastGrid.appendChild(card);
  }

  weatherContent.classList.add('active');
}

searchForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const query = cityInput.value.trim();

  if (!query) {
    showStatus('Please enter a city name before searching.', 'error');
    return;
  }

  const validCityPattern = /^[a-zA-Z\s\-'.]+$/;
  if (!validCityPattern.test(query)) {
    showStatus('City names should only contain letters, spaces, or hyphens.', 'error');
    return;
  }

  fetchWeatherDashboard(query);
});

// Load default city on startup
fetchWeatherDashboard('New Delhi');
