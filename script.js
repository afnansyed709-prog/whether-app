class WeatherApp {
    constructor() {
        // ⚠️ REPLACE WITH YOUR FREE API KEY from https://openweathermap.org/api
        this.apiKey = '8bb071d5aae01f76f4545e7b0986ac6c'; // Demo key - GET YOUR OWN!
        this.baseUrl = 'https://api.openweathermap.org/data/2.5';
        this.currentUnit = 'metric';
        this.currentCity = '';
        this.isLoading = false;
        
        this.elements = null;
        this.init();
    }

    init() {
        try {
            this.cacheElements();
            this.bindEvents();
            this.loadTheme();
            this.getCurrentLocation();
        } catch (error) {
            console.error('App initialization failed:', error);
            this.showError('App failed to initialize. Please refresh.');
        }
    }

    cacheElements() {
        this.elements = {
            appContainer: document.getElementById('appContainer'),
            searchInput: document.getElementById('searchInput'),
            searchBtn: document.getElementById('searchBtn'),
            locationBtn: document.getElementById('locationBtn'),
            themeToggle: document.getElementById('themeToggle'),
            unitToggle: document.getElementById('unitToggle'),
            loadingScreen: document.getElementById('loadingScreen'),
            errorScreen: document.getElementById('errorScreen'),
            currentWeather: document.getElementById('currentWeather'),
            forecastSection: document.getElementById('forecastSection'),
            
            // Current weather
            cityName: document.getElementById('cityName'),
            localTime: document.getElementById('localTime'),
            currentTemp: document.getElementById('currentTemp'),
            tempUnit: document.getElementById('tempUnit'),
            weatherIcon: document.getElementById('weatherIcon'),
            weatherDesc: document.getElementById('weatherDesc'),
            feelsLike: document.getElementById('feelsLike'),
            humidity: document.getElementById('humidity'),
            windSpeed: document.getElementById('windSpeed'),
            pressure: document.getElementById('pressure'),
            
            errorMessage: document.getElementById('errorMessage'),
            retryBtn: document.getElementById('retryBtn'),
            forecastGrid: document.getElementById('forecastGrid')
        };

        // Validate all elements exist
        Object.values(this.elements).forEach((el, index) => {
  if (!el) {
    throw new Error(`Element ${Object.keys(this.elements)[index]} not found`);
  }
});
    }

    bindEvents() {
        this.elements.searchBtn.addEventListener('click', () => this.searchWeather());
        this.elements.searchInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.searchWeather();
        });

        this.elements.locationBtn.addEventListener('click', () => this.getCurrentLocation());
        this.elements.themeToggle.addEventListener('click', () => this.toggleTheme());
        this.elements.retryBtn.addEventListener('click', () => this.getCurrentLocation());

        // Unit toggle
        this.elements.unitToggle.addEventListener('click', (e) => {
            const btn = e.target.closest('.unit-btn');
            if (btn && btn.dataset.unit) {
                this.switchUnit(btn.dataset.unit);
            }
        });

        // Show/hide unit toggle
        this.elements.appContainer.addEventListener('mouseenter', () => {
            this.elements.unitToggle.style.display = 'flex';
        });
        this.elements.appContainer.addEventListener('mouseleave', () => {
            setTimeout(() => {
                if (!this.elements.unitToggle.matches(':hover')) {
                    this.elements.unitToggle.style.display = 'none';
                }
            }, 100);
        });
    }

    async searchWeather() {
        const query = this.elements.searchInput.value.trim();
        if (!query) {
            this.elements.searchInput.focus();
            return;
        }

        await this.fetchAndDisplayWeather(query);
        this.currentCity = query;
    }

    async getCurrentLocation() {
        if (this.isLoading) return;

        try {
            this.elements.locationBtn.disabled = true;
            this.elements.locationBtn.textContent = '🔄';
            
            const position = await this.getGeolocation();
            const { lat, lon } = position.coords;
            
            await this.fetchAndDisplayWeatherByCoords(lat, lon);
        } catch (error) {
            this.showError('Location access denied. Search manually or enable location services.');
        } finally {
            this.elements.locationBtn.disabled = false;
            this.elements.locationBtn.textContent = '📍';
        }
    }

    getGeolocation() {
        return new Promise((resolve, reject) => {
            if (!navigator.geolocation) {
                reject(new Error('Geolocation not supported by browser'));
                return;
            }

            navigator.geolocation.getCurrentPosition(
                resolve,
                (error) => {
                    switch (error.code) {
                        case error.PERMISSION_DENIED:
                            reject(new Error('Location access denied'));
                            break;
                        case error.POSITION_UNAVAILABLE:
                            reject(new Error('Location unavailable'));
                            break;
                        default:
                            reject(new Error('Location error occurred'));
                    }
                },
                { timeout: 10000, enableHighAccuracy: true }
            );
        });
    }

    async fetchAndDisplayWeather(query) {
        this.isLoading = true;
        this.showLoading();

        try {
            const weatherData = await this.fetchWeather(query);
            this.displayWeather(weatherData);
        } catch (error) {
            console.error('Weather fetch error:', error);
            this.showError(error.message || 'Failed to fetch weather data');
        } finally {
            this.isLoading = false;
        }
    }

    async fetchAndDisplayWeatherByCoords(lat, lon) {
        this.isLoading = true;
        this.showLoading();

        try {
            const weatherData = await this.fetchWeatherByCoords(lat, lon);
            this.displayWeather(weatherData);
        } catch (error) {
            console.error('Weather by coords error:', error);
            this.showError(error.message || 'Failed to fetch weather data');
        } finally {
            this.isLoading = false;
        }
    }

    async fetchWeather(query) {
  const url = `${this.baseUrl}/weather?q=${encodeURIComponent(query)}&appid=${this.apiKey}&units=${this.currentUnit}`;
  return this.makeApiRequest(url, 'City not found');
}
// Fetch weather by coordinates
async fetchWeatherByCoords(lat, lon) {
  const url = `${this.baseUrl}/weather?lat=${lat}&lon=${lon}&appid=${this.apiKey}&units=${this.currentUnit}`;
  return this.makeApiRequest(url, 'Weather data unavailable');
}
// Fetch forecast data
async fetchForecast(lat, lon) {
  try {
    const url = `${this.baseUrl}/forecast?lat=${lat}&lon=${lon}&appid=${this.apiKey}&units=${this.currentUnit}`;
    const response = await fetch(url);
    if (!response.ok) return [];
    const data = await response.json();
    return data;
  } catch (error) {
    console.error('Error fetching forecast:', error);
    return [];
  }
    }

    async makeApiRequest(url, defaultError) {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 10000);

        try {
            const response = await fetch(url, { 
                signal: controller.signal 
            });

            clearTimeout(timeoutId);

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}));
                const message = errorData.message || defaultError;
                throw new Error(message.charAt(0).toUpperCase() + message.slice(1));
            }

            const weatherData = await response.json();
            const forecastData = await this.fetchForecast(weatherData.coord.lat, weatherData.coord.lon);
            
            return { ...weatherData, forecast: forecastData };
        } catch (error) {
            if (error.name === 'AbortError') {
                throw new Error('Request timeout. Please try again.');
            }
            throw error;
        }
    }

    displayWeather(data) {
        // Hide other screens
        this.elements.loadingScreen.style.display = 'none';
        this.elements.errorScreen.style.display = 'none';
        this.elements.currentWeather.style.display = 'block';
        this.elements.forecastSection.style.display = 'block';

        // Current weather data
        this.elements.cityName.textContent = data.name || 'Unknown';
        this.elements.currentTemp.textContent = Math.round(data.main.temp) || '--';
        this.elements.tempUnit.textContent = this.currentUnit === 'metric' ? '°C' : '°F';
        this.elements.weatherDesc.textContent = data.weather[0]?.description || 'No description';
        
        const iconUrl = data.weather[0] ? 
            https://openweathermap.org/img/wn/${data.weather[0].icon}@4x.png : 
            'https://openweathermap.org/img/wn/01d@4x.png';
        this.elements.weatherIcon.src = iconUrl;
        this.elements.weatherIcon.alt = data.weather[0]?.description || 'Weather icon';

        // Details
        this.elements.feelsLike.textContent = `${Math.round(data.main.feels_like || 0)}°`;
this.elements.humidity.textContent = `${data.main.humidity || 0}%`;
this.elements.windSpeed.textContent = `${Math.round(data.wind?.speed || 0)} ${this.currentUnit === 'metric' ? 'm/s' : 'mph'}`;
this.elements.pressure.textContent = `${data.main.pressure || 0} hPa`;

        // Local time
        try {
            const localDate = new Date((data.dt || Date.now()) * 1000);
            this.elements.localTime.textContent = localDate.toLocaleString('en-US', { 
                weekday: 'long', 
                hour: 'numeric', 
                minute: '2-digit',
                timeZoneName: 'short'
            });
        } catch {
            this.elements.localTime.textContent = new Date().toLocaleString();
        }

        // Forecast
        this.displayForecast(data.forecast || []);
    }

    displayForecast(forecast) {
        this.elements.forecastGrid.innerHTML = '';
        
        forecast.forEach(item => {
            const date = new Date(item.dt * 1000);
            const dayName = date.toLocaleDateString('en-US', { weekday: 'short' });
            
            const card = document.createElement('div');
            card.className = 'forecast-card';
            card.innerHTML = `
                <div class="forecast-date">${dayName}</div>
                <img src="https://openweathermap.org/img/wn/${item.weather[0]?.icon || '01d'}@2x.png" 
                     alt="${item.weather[0]?.description || ''}" 
                     class="forecast-icon">
                <div class="forecast-temp">${Math.round(item.main.temp)}°</div>
                <div class="forecast-desc">${item.weather[0]?.description || ''}</div>
            `;
            this.elements.forecastGrid.appendChild(card);
        });
    }

    switchUnit(unit) {
        if (unit === this.currentUnit) return;
        
        this.currentUnit = unit;
        
        // Update active button
        document.querySelectorAll('.unit-btn').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.unit === unit);
        });

        // Refresh data if available
        if (this.currentCity) {
            this.elements.searchInput.value = this.currentCity;
            this.searchWeather();
        } else {
            this.getCurrentLocation();
        }
    }

    toggleTheme() {
        const currentTheme = document.documentElement.getAttribute('data-theme');
        const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
        
        document.documentElement.setAttribute('data-theme', newTheme);
        localStorage.setItem('weatherapp-theme', newTheme);
        
        const icon = this.elements.themeToggle.querySelector('.theme-icon');
        icon.textContent = newTheme === 'dark' ? '☀️' : '🌙';
    }

    loadTheme() {
        try {
            const savedTheme = localStorage.getItem('weatherapp-theme') || 'light';
            document.documentElement.setAttribute('data-theme', savedTheme);
            
            const icon = this.elements.themeToggle.querySelector('.theme-icon');
            icon.textContent = savedTheme === 'dark' ? '☀️' : '🌙';
        } catch (error) {
            console.warn('Theme loading failed:', error);
        }
    }

    showLoading() {
        this.elements.loadingScreen.style.display = 'flex';
        this.elements.errorScreen.style.display = 'none';
        this.elements.currentWeather.style.display = 'none';
        this.elements.forecastSection.style.display = 'none';
        this.elements.unitToggle.style.display = 'none';
    }

    showError(message) {
        this.elements.errorScreen.style.display = 'flex';
        this.elements.loadingScreen.style.display = 'none';
        this.elements.currentWeather.style.display = 'none';
        this.elements.forecastSection.style.display = 'none';
        this.elements.unitToggle.style.display = 'none';
        this.elements.errorMessage.textContent = message;
    }
}

// Initialize when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        new WeatherApp();
    });
} else {
    new WeatherApp();
}