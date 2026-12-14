const searchForm = document.getElementById("searchForm");
const cityInput = document.getElementById("cityInput");
const searchBtn = document.getElementById("searchBtn");
const locationBtn = document.getElementById("locationBtn");

const message = document.getElementById("message");
const dashboard = document.getElementById("weatherDashboard");

// Weather code descriptions and icons
function getWeatherInfo(code, isDay = 1) {

    if (code === 0) {
        return {
            condition: "Clear Sky",
            icon: isDay ? "☀️" : "🌙"
        };
    }

    if (code === 1) {
        return { condition: "Mainly Clear", icon: "🌤️" };
    }

    if (code === 2) {
        return { condition: "Partly Cloudy", icon: "⛅" };
    }

    if (code === 3) {
        return { condition: "Overcast", icon: "☁️" };
    }

    if ([45, 48].includes(code)) {
        return { condition: "Foggy", icon: "🌫️" };
    }

    if ([51, 53, 55, 56, 57].includes(code)) {
        return { condition: "Drizzle", icon: "🌦️" };
    }

    if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code)) {
        return { condition: "Rainy", icon: "🌧️" };
    }

    if ([71, 73, 75, 77, 85, 86].includes(code)) {
        return { condition: "Snowfall", icon: "❄️" };
    }

    if ([95, 96, 99].includes(code)) {
        return { condition: "Thunderstorm", icon: "⛈️" };
    }

    return { condition: "Unknown", icon: "🌡️" };
}

// Show status messages
function showMessage(text) {
    message.textContent = text;
}

// Search city using Open-Meteo Geocoding API
async function searchCity(city) {

    try {
        setLoading(true);
        showMessage("Searching for city...");

        const url =
            `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`;

        const response = await fetch(url);

        if (!response.ok) {
            throw new Error("Unable to search city.");
        }

        const data = await response.json();

        if (!data.results || data.results.length === 0) {
            throw new Error("City not found. Please check the spelling.");
        }

        const place = data.results[0];

        await getWeather(
            place.latitude,
            place.longitude,
            place.name,
            place.country || "Unknown location"
        );

    } catch (error) {
        dashboard.hidden = true;
        showMessage(error.message);
    } finally {
        setLoading(false);
    }
}

// Fetch weather using coordinates
async function getWeather(latitude, longitude, city, country) {

    showMessage("Fetching weather information...");

    const url =
        `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=6`;

    try {

        const response = await fetch(url);

        if (!response.ok) {
            throw new Error("Unable to fetch weather information.");
        }

        const data = await response.json();

        if (!data.current || !data.daily) {
            throw new Error("Weather data is unavailable.");
        }

        displayCurrentWeather(data, city, country);
        displayForecast(data.daily);

        dashboard.hidden = false;
        showMessage(`Showing weather for ${city}.`);

    } catch (error) {
        dashboard.hidden = true;
        showMessage(error.message);
        throw error;
    }
}

// Display current weather
function displayCurrentWeather(data, city, country) {

    const current = data.current;
    const daily = data.daily;

    const weather = getWeatherInfo(
        current.weather_code,
        current.is_day
    );

    document.getElementById("cityName").textContent = city;
    document.getElementById("countryName").textContent = country;

    document.getElementById("temperature").textContent =
        Math.round(current.temperature_2m);

    document.getElementById("weatherIcon").textContent =
        weather.icon;

    document.getElementById("condition").textContent =
        weather.condition;

    document.getElementById("feelsLike").textContent =
        `${Math.round(current.apparent_temperature)}°C`;

    document.getElementById("humidity").textContent =
        `${current.relative_humidity_2m}%`;

    document.getElementById("windSpeed").textContent =
        `${Math.round(current.wind_speed_10m)} km/h`;

    document.getElementById("minMax").textContent =
        `${Math.round(daily.temperature_2m_min[0])}° / ${Math.round(daily.temperature_2m_max[0])}°C`;

    document.getElementById("precipitation").textContent =
        `${current.precipitation} mm`;

    const date = new Date(current.time);

    document.getElementById("currentDate").textContent =
        date.toLocaleDateString("en-IN", {
            weekday: "long",
            day: "numeric",
            month: "short",
            year: "numeric"
        });
}

// Display five-day forecast
function displayForecast(daily) {

    const forecastGrid = document.getElementById("forecastGrid");

    forecastGrid.innerHTML = "";

    // Skip today's forecast and show the next five days
    for (let i = 1; i < daily.time.length; i++) {

        const date = new Date(`${daily.time[i]}T12:00:00`);

        const dayName = date.toLocaleDateString("en-IN", {
            weekday: "short"
        });

        const weather = getWeatherInfo(daily.weather_code[i]);

        const maxTemp = Math.round(daily.temperature_2m_max[i]);
        const minTemp = Math.round(daily.temperature_2m_min[i]);

        const card = document.createElement("div");
        card.className = "forecast-card";

        const day = document.createElement("p");
        day.className = "forecast-day";
        day.textContent = dayName;

        const icon = document.createElement("div");
        icon.className = "forecast-icon";
        icon.textContent = weather.icon;

        const condition = document.createElement("p");
        condition.className = "forecast-condition";
        condition.textContent = weather.condition;

        const temperatures = document.createElement("p");
        temperatures.className = "forecast-temperatures";

        const high = document.createTextNode(`${maxTemp}°`);
        const low = document.createElement("span");
        low.textContent = `${minTemp}°`;

        temperatures.append(high, low);

        card.append(day, icon, condition, temperatures);

        forecastGrid.appendChild(card);
    }
}

// Handle city search
searchForm.addEventListener("submit", event => {

    event.preventDefault();

    const city = cityInput.value.trim();

    if (!city) {
        showMessage("Please enter a city name.");
        return;
    }

    searchCity(city);
});

// Get weather using device location
locationBtn.addEventListener("click", () => {

    if (!navigator.geolocation) {
        showMessage("Geolocation is not supported by your browser.");
        return;
    }

    locationBtn.disabled = true;
    showMessage("Getting your location...");

    navigator.geolocation.getCurrentPosition(

        async position => {

            try {
                const latitude = position.coords.latitude;
                const longitude = position.coords.longitude;

                await getWeather(
                    latitude,
                    longitude,
                    "Your Location",
                    "Current area"
                );

            } catch (error) {
                showMessage(error.message);
            } finally {
                locationBtn.disabled = false;
            }
        },

        error => {

            locationBtn.disabled = false;

            if (error.code === error.PERMISSION_DENIED) {
                showMessage("Location permission was denied. Search by city instead.");
            } else if (error.code === error.TIMEOUT) {
                showMessage("Location request timed out. Please try again.");
            } else {
                showMessage("Unable to get your location. Please search by city.");
            }
        },

        {
            enableHighAccuracy: false,
            timeout: 10000,
            maximumAge: 300000
        }
    );
});

// Loading state
function setLoading(isLoading) {

    searchBtn.disabled = isLoading;
    searchBtn.textContent = isLoading ? "Loading..." : "Search";
}