// Weather App - Shortened Version
const API_KEY = '27d07b7c3e1108567fc7f88a390de965';
const API_BASE = 'https://api.openweathermap.org/data/2.5';
const GEO_API = 'https://api.openweathermap.org/geo/1.0';

let unit = 'metric', currentTempC = null, recentSearches = [];

const el = {
    cityInput: document.getElementById('city-input'),
    searchBtn: document.getElementById('search-btn'),
    currentBtn: document.getElementById('current-location-btn'),
    weather: document.getElementById('current-weather'),
    forecastSec: document.getElementById('forecast-section'),
    forecastContainer: document.getElementById('forecast-container'),
    loading: document.getElementById('loading-spinner'),
    error: document.getElementById('error-message'),
    errorText: document.getElementById('error-text'),
    closeError: document.getElementById('close-error'),
    tempToggle: document.getElementById('temp-unit-toggle'),
    recent: document.getElementById('recent-searches'),
    recentList: document.getElementById('recent-searches-list'),
    clearSearches: document.getElementById('clear-searches')
};

// Init
function init() {
    loadRecent();
    setupListeners();
    if (!API_KEY) showError('Configure OpenWeatherMap API key in app.js');
}

function setupListeners() {
    el.searchBtn.addEventListener('click', searchCity);
    el.cityInput.addEventListener('keypress', e => e.key === 'Enter' && searchCity());
    el.cityInput.addEventListener('focus', () => recentSearches.length && el.recent.classList.remove('hidden'));
    el.currentBtn.addEventListener('click', getLocationWeather);
    el.closeError.addEventListener('click', hideError);
    el.tempToggle.addEventListener('click', toggleUnit);
    el.clearSearches?.addEventListener('click', () => {
        recentSearches = [];
        localStorage.removeItem('recentSearches');
        el.recent.classList.add('hidden');
    });
    el.error.addEventListener('click', e => e.target === el.error && hideError());
    document.addEventListener('click', e => {
        if (!el.cityInput.contains(e.target) && !el.recent.contains(e.target)) el.recent.classList.add('hidden');
    });
}

// Search
async function searchCity() {
    const city = el.cityInput.value.trim();
    if (!/^[a-zA-Z\s\-]{2,}$/.test(city)) return showError('Enter a valid city name');
    await fetchWeatherByCity(city);
}

// Fetch by city
async function fetchWeatherByCity(city) {
    try {
        showLoading(); hideError();
        const geo = await fetch(`${GEO_API}/direct?q=${encodeURIComponent(city)}&limit=1&appid=${API_KEY}`).then(r => r.json());
        if (!geo.length) throw new Error(`City "${city}" not found`);
        const { lat, lon, name, country } = geo[0];
        await fetchWeatherData(lat, lon, `${name}, ${country}`);
        addToRecent(`${name}, ${country}`);
    } catch (err) { showError(err.message || 'Failed to fetch weather'); }
    finally { hideLoading(); }
}

// Fetch by location
function getLocationWeather() {
    if (!navigator.geolocation) return showError('Geolocation not supported');
    showLoading(); hideError();
    navigator.geolocation.getCurrentPosition(async pos => {
        try {
            const { latitude, longitude } = pos.coords;
            const geo = await fetch(`${GEO_API}/reverse?lat=${latitude}&lon=${longitude}&limit=1&appid=${API_KEY}`).then(r => r.json());
            const city = geo.length ? `${geo[0].name}, ${geo[0].country}` : 'Your Location';
            await fetchWeatherData(latitude, longitude, city);
            addToRecent(city);
        } catch { showError('Failed to fetch location weather'); }
        finally { hideLoading(); }
    }, err => {
        hideLoading();
        const msgs = ['Permission denied','Position unavailable','Request timed out'];
        showError(msgs[err.code-1] || 'Unable to get location');
    });
}

// Fetch Weather Data
async function fetchWeatherData(lat, lon, city) {
    const [current, forecast] = await Promise.all([
        fetch(`${API_BASE}/weather?lat=${lat}&lon=${lon}&units=${unit}&appid=${API_KEY}`).then(r => r.json()),
        fetch(`${API_BASE}/forecast?lat=${lat}&lon=${lon}&units=${unit}&appid=${API_KEY}`).then(r => r.json())
    ]);
    displayCurrent(current, city);
    displayForecast(forecast);
    updateBackground(current.weather[0].main.toLowerCase());
}

// Display current weather
function displayCurrent(data, city) {
    const { main, weather, wind, visibility } = data;
    currentTempC = unit === 'metric' ? main.temp : (main.temp - 32) * 5/9;

    document.getElementById('city-name').textContent = city.toUpperCase();
    document.getElementById('current-date').textContent = formatDate(new Date());
    document.getElementById('temperature').textContent = Math.round(main.temp);
    document.getElementById('weather-description').textContent = weather[0].description;
    document.getElementById('humidity').textContent = `${main.humidity}%`;
    document.getElementById('wind-speed').textContent = `${Math.round(wind.speed)} ${unit === 'metric' ? 'm/s' : 'mph'}`;
    document.getElementById('pressure').textContent = `${main.pressure} hPa`;
    document.getElementById('visibility').textContent = `${(visibility/1000).toFixed(1)} km`;
    document.getElementById('weather-icon').src = `https://openweathermap.org/img/wn/${weather[0].icon}@2x.png`;
    document.getElementById('weather-icon').alt = weather[0].description;

    checkTempAlert(main.temp);
    el.weather.classList.remove('hidden');
}

// Temperature Alerts
function checkTempAlert(temp) {
    const alertEl = document.getElementById('temp-alert');
    const alertText = document.getElementById('temp-alert-text');
    const tC = unit === 'imperial' ? (temp-32)*5/9 : temp;

    if(tC>40) { alertText.textContent='⚠️ Extreme Heat! Stay hydrated'; alertEl.classList.remove('hidden'); }
    else if(tC<-10){ alertText.textContent='❄️ Extreme Cold! Dress warmly'; alertEl.classList.remove('hidden'); }
    else alertEl.classList.add('hidden');
}

// Forecast
function displayForecast(data){
    const forecasts = [], todayStr = new Date().toLocaleDateString();
    const processed = new Set();
    for(const f of data.list){
        const d = new Date(f.dt*1000), ds=d.toLocaleDateString();
        if(ds===todayStr) continue;
        if(!processed.has(ds) && forecasts.length<5 && d.getHours()>=11 && d.getHours()<=14){ processed.add(ds); forecasts.push(f);}
    }
    if(forecasts.length<5){
        for(const f of data.list){
            const d = new Date(f.dt*1000), ds=d.toLocaleDateString();
            if(ds===todayStr || processed.has(ds)) continue;
            processed.add(ds); forecasts.push(f);
            if(forecasts.length>=5) break;
        }
    }
    el.forecastContainer.innerHTML=''; forecasts.forEach((f,i)=>el.forecastContainer.appendChild(createForecastCard(f)));
    el.forecastSec.classList.remove('hidden');
}

function createForecastCard(f){
    const d=new Date(f.dt*1000), {main,weather,wind}=f;
    const card=document.createElement('div');
    card.className='forecast-card bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl p-6 text-center';
    card.innerHTML=`
        <p class="text-white/80 font-medium mb-3 font-body">${formatForecastDate(d)}</p>
        <img src="https://openweathermap.org/img/wn/${weather[0].icon}@2x.png" alt="${weather[0].description}" class="w-20 h-20 mx-auto mb-3">
        <p class="text-3xl font-display text-white mb-2">${Math.round(main.temp)}°${unit==='metric'?'C':'F'}</p>
        <p class="text-white/90 capitalize mb-4 font-body text-sm">${weather[0].description}</p>
        <div class="space-y-2 text-sm">
            <div class="flex items-center justify-between bg-white/10 rounded-lg p-2">
                <div class="flex items-center gap-2"><span class="text-white/70 font-body">Temp</span></div>
                <span class="text-white font-medium">${Math.round(main.temp)}°</span>
            </div>
            <div class="flex items-center justify-between bg-white/10 rounded-lg p-2">
                <div class="flex items-center gap-2"><span class="text-white/70 font-body">Wind</span></div>
                <span class="text-white font-medium">${Math.round(wind.speed)} ${unit==='metric'?'m/s':'mph'}</span>
            </div>
            <div class="flex items-center justify-between bg-white/10 rounded-lg p-2">
                <div class="flex items-center gap-2"><span class="text-white/70 font-body">Humidity</span></div>
                <span class="text-white font-medium">${main.humidity}%</span>
            </div>
        </div>`;
    return card;
}

// Toggle Celsius/Fahrenheit
function toggleUnit(){
    if(!currentTempC) return;
    unit = unit==='metric'?'imperial':'metric';
    el.tempToggle.textContent = unit==='metric'?'°C':'°F';
    const t = unit==='imperial'? (currentTempC*9/5)+32 : currentTempC;
    document.getElementById('temperature').textContent=Math.round(t);
    checkTempAlert(t);
}

// Background
function updateBackground(weather){
    const b=document.body;
    b.className=''; 
    const h=new Date().getHours(), night=h<6||h>18;
    const map = {clear: night?'clear-night':'clear-day', clouds:'clouds', rain:'rain', drizzle:'rain', thunderstorm:'thunderstorm', snow:'snow', mist:'mist', fog:'mist', haze:'mist'};
    b.classList.add(map[weather]||'clouds');
}

// Recent Searches
function loadRecent(){
    const stored=localStorage.getItem('recentSearches');
    if(stored){ recentSearches=JSON.parse(stored); updateRecentUI(); }
}

function addToRecent(city){
    recentSearches=recentSearches.filter(c=>c!==city);
    recentSearches.unshift(city);
    recentSearches=recentSearches.slice(0,5);
    localStorage.setItem('recentSearches',JSON.stringify(recentSearches));
    updateRecentUI();
}

function updateRecentUI(){
    if(!recentSearches.length){ el.recent.classList.add('hidden'); return; }
    el.recentList.innerHTML='';
    recentSearches.forEach(city=>{
        const item=document.createElement('div');
        item.className='recent-search-item px-4 py-2 rounded-lg text-white/90 font-body flex items-center justify-between';
        item.tabIndex=0; item.role='button'; item.ariaLabel=`Search weather for ${city}`;
        item.innerHTML=`<span>${city}</span><svg class="w-4 h-4 text-white/50" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7"/></svg>`;
        const handleClick=()=>{ el.cityInput.value=city.split(',')[0]; fetchWeatherByCity(city.split(',')[0]); el.recent.classList.add('hidden'); };
        item.addEventListener('click', handleClick);
        item.addEventListener('keypress', e=>['Enter',' '].includes(e.key)&&handleClick());
        el.recentList.appendChild(item);
    });
    el.recent.classList.remove('hidden');
}

// Utilities
const formatDate = d=>d.toLocaleDateString('en-US',{weekday:'long',year:'numeric',month:'long',day:'numeric'});
function formatForecastDate(d){ const t=new Date(), tm=new Date(); tm.setDate(tm.getDate()+1); return d.toDateString()===t.toDateString()?'Today':d.toDateString()===tm.toDateString()?'Tomorrow':d.toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric'});}
function showLoading(){ el.loading.classList.remove('hidden'); el.weather.classList.add('hidden'); el.forecastSec.classList.add('hidden');}
function hideLoading(){ el.loading.classList.add('hidden');}
function showError(msg){ el.errorText.textContent=msg; el.error.classList.remove('hidden'); setTimeout(hideError,5000);}
function hideError(){ el.error.classList.add('hidden');}

// Start app
document.readyState==='loading'?document.addEventListener('DOMContentLoaded',init):init();
