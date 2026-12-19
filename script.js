
// ==========================================
// RAINOVA - SMART RAIN FORECAST APPLICATION
// ==========================================

// HTML Elements
const cityName = document.getElementById("cityName");
const weatherStatus = document.getElementById("weatherStatus");
const temperature = document.getElementById("temperature");
const rainChance = document.getElementById("rainChance");
const hourlyForecast = document.getElementById("hourlyForecast");
const dateSelector = document.getElementById("dateSelector");
const rainfallCards = document.getElementById("rainfallCards");
const rainfallChartCanvas = document.getElementById("rainfallChart");

const searchBtn = document.getElementById("searchBtn");
const cityInput = document.getElementById("cityInput");
const locationBtn = document.getElementById("locationBtn");

let weatherData = null;
let rainfallChartInstance = null;


// ==========================================
// WEATHER DESCRIPTIONS
// ==========================================

function getWeatherDescription(code) {

    const weatherCodes = {
        0: "Clear Sky",
        1: "Mainly Clear",
        2: "Partly Cloudy",
        3: "Overcast",
        45: "Foggy",
        48: "Depositing Rime Fog",
        51: "Light Drizzle",
        53: "Moderate Drizzle",
        55: "Dense Drizzle",
        56: "Freezing Drizzle",
        57: "Dense Freezing Drizzle",
        61: "Slight Rain",
        63: "Moderate Rain",
        65: "Heavy Rain",
        66: "Freezing Rain",
        67: "Heavy Freezing Rain",
        71: "Slight Snow",
        73: "Moderate Snow",
        75: "Heavy Snow",
        77: "Snow Grains",
        80: "Rain Showers",
        81: "Moderate Rain Showers",
        82: "Heavy Rain Showers",
        85: "Snow Showers",
        86: "Heavy Snow Showers",
        95: "Thunderstorm",
        96: "Thunderstorm with Hail",
        99: "Severe Thunderstorm"
    };

    return weatherCodes[code] || "Weather Conditions";
}


// ==========================================
// HOURLY FORECAST
// ==========================================

function displayHourlyForecast(data, selectedDate) {

    hourlyForecast.innerHTML = "";

    const selectedHours = data.hourly.time
        .map((time, index) => ({
            time: time,
            probability: data.hourly.precipitation_probability[index],
            rainfall: data.hourly.precipitation[index]
        }))
        .filter(hour => hour.time.startsWith(selectedDate));

    if (selectedHours.length === 0) {
        hourlyForecast.textContent = "No hourly forecast available.";
        return;
    }

    selectedHours.forEach(hour => {

        const time = new Date(hour.time);

        const formattedTime = time.toLocaleTimeString(
            "en-IN",
            {
                hour: "numeric",
                hour12: true
            }
        );

        const forecastCard = document.createElement("div");

        forecastCard.className = "hourly-card";

        forecastCard.innerHTML = `
            <p>${formattedTime}</p>
            <h3>${hour.probability ?? "--"}%</h3>
            <span>Rain chance</span>
            <p>${hour.rainfall ?? "--"} mm</p>
        `;

        hourlyForecast.appendChild(forecastCard);

    });
}


// ==========================================
// THREE-DAY DATE SELECTOR
// ==========================================

function displayDateSelector(data) {

    const today = data.current.time.split("T")[0];

    const availableDates = [
        ...new Set(
            data.hourly.time.map(time => time.split("T")[0])
        )
    ];

    const nextThreeDays = availableDates
        .filter(date => date > today)
        .slice(0, 3);

    dateSelector.innerHTML = "";

    nextThreeDays.forEach((date, index) => {

        const dateObject = new Date(date + "T12:00:00");

        const dayName = dateObject.toLocaleDateString(
            "en-IN",
            { weekday: "long" }
        );

        const formattedDate = dateObject.toLocaleDateString(
            "en-IN",
            { day: "numeric", month: "short" }
        );

        const card = document.createElement("button");

        card.className = "date-card";
        card.type = "button";

        card.innerHTML = `
            <h3>${formattedDate}</h3>
            <p>${index === 0 ? "Tomorrow" : dayName}</p>
        `;

        card.addEventListener("click", () => {

            document.querySelectorAll(".date-card")
                .forEach(button => button.classList.remove("active"));

            card.classList.add("active");

            displayHourlyForecast(data, date);

        });

        dateSelector.appendChild(card);

        // Automatically select the first date
        if (index === 0) {

            card.classList.add("active");

            displayHourlyForecast(data, date);

        }

    });

}


// ==========================================
// DAILY RAINFALL SUMMARY
// ==========================================

function displayRainfallSummary(data) {

    rainfallCards.innerHTML = "";

    const today = data.current.time.split("T")[0];

    const dailyData = {};

    data.hourly.time.forEach((time, index) => {

        const date = time.split("T")[0];

        if (!dailyData[date]) {

            dailyData[date] = {
                rainfall: 0,
                probabilities: []
            };

        }

        const rainfall = Number(
            data.hourly.precipitation[index] ?? 0
        );

        dailyData[date].rainfall += rainfall;

        const probability =
            data.hourly.precipitation_probability[index];

        if (probability !== null && probability !== undefined) {

            dailyData[date].probabilities.push(Number(probability));

        }

    });

    // Select the next three days, excluding today
    const nextThreeDays = Object.keys(dailyData)
        .filter(date => date > today)
        .slice(0, 3);

    if (nextThreeDays.length === 0) {

        rainfallCards.textContent = "No rainfall summary available.";
        return;

    }

    nextThreeDays.forEach(date => {

        const day = new Date(date + "T12:00:00");

        const formattedDate = day.toLocaleDateString("en-IN", {
            weekday: "long",
            day: "numeric",
            month: "short"
        });

        const rainfall = dailyData[date].rainfall.toFixed(1);

        const probabilities = dailyData[date].probabilities;

        const maxProbability = probabilities.length
            ? Math.max(...probabilities)
            : "--";

        const card = document.createElement("div");

        card.className = "rainfall-card";

        card.innerHTML = `
            <h3>${formattedDate}</h3>
            <p>Expected Rainfall</p>
            <h2>${rainfall} mm</h2>
            <p>Rain Probability</p>
            <span>${maxProbability}% chance of rain</span>
        `;

        rainfallCards.appendChild(card);

    });

}


// ==========================================
// THREE-DAY RAINFALL CHART
// ==========================================

function displayRainfallChart(data) {

    if (!rainfallChartCanvas) {
        console.error("Rainfall chart canvas not found.");
        return;
    }

    if (typeof Chart === "undefined") {
        console.error("Chart.js has not loaded. Check the Chart.js script in HTML.");
        return;
    }

    const today = data.current.time.split("T")[0];

    const dailyRainfall = {};

    data.hourly.time.forEach((time, index) => {

        const date = time.split("T")[0];

        if (date > today) {

            if (!dailyRainfall[date]) {
                dailyRainfall[date] = 0;
            }

            dailyRainfall[date] += Number(
                data.hourly.precipitation[index] ?? 0
            );

        }

    });

    const dates = Object.keys(dailyRainfall).slice(0, 3);

    const rainfallValues = dates.map(date =>
        Number(dailyRainfall[date].toFixed(1))
    );

    const labels = dates.map(date =>
        new Date(date + "T12:00:00").toLocaleDateString("en-IN", {
            weekday: "short",
            day: "numeric",
            month: "short"
        })
    );

    // Remove the previous chart before creating a new one
    if (rainfallChartInstance) {
        rainfallChartInstance.destroy();
    }

    rainfallChartInstance = new Chart(rainfallChartCanvas, {

        type: "bar",

        data: {

            labels: labels,

            datasets: [{

                label: "Expected Rainfall (mm)",

                data: rainfallValues,

                backgroundColor: "#69b7ff",

                borderColor: "#8ecaff",

                borderWidth: 1,

                borderRadius: 10,

                barThickness: 55

            }]

        },

        options: {

            responsive: true,

            maintainAspectRatio: false,

            plugins: {

                legend: {

                    labels: {
                        color: "#ffffff"
                    }

                },

                tooltip: {

                    callbacks: {

                        label: function(context) {
                            return `Rainfall: ${context.parsed.y} mm`;
                        }

                    }

                }

            },

            scales: {

                x: {

                    ticks: {
                        color: "#b8c7dc"
                    },

                    grid: {
                        display: false
                    }

                },

                y: {

                    beginAtZero: true,

                    title: {

                        display: true,

                        text: "Rainfall (mm)",

                        color: "#b8c7dc"

                    },

                    ticks: {
                        color: "#b8c7dc"
                    },

                    grid: {
                        color: "#294365"
                    }

                }

            }

        }

    });

}


// ==========================================
// SEARCH CITY
// ==========================================

async function searchCity() {

    const city = cityInput.value.trim();

    if (!city) {
        alert("Please enter a city name.");
        return;
    }

    try {

        cityName.textContent = "Searching...";

        const geoURL =
            `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`;

        const response = await fetch(geoURL);

        if (!response.ok) {
            throw new Error("City search failed.");
        }

        const result = await response.json();

        if (!result.results || result.results.length === 0) {

            alert("City not found. Please try another city.");

            cityName.textContent = "Location not found";

            return;

        }

        const location = result.results[0];

        await getWeather(
            location.latitude,
            location.longitude,
            location.name
        );

    } catch (error) {

        console.error("City Search Error:", error);

        cityName.textContent = "Search failed";

        alert("Unable to search city. Please try again.");

    }

}


// ==========================================
// FETCH WEATHER INFORMATION
// ==========================================

async function getWeather(
    latitude = 13.110721,
    longitude = 80.2459,
    city = "Chennai"
) {

    try {

        weatherStatus.textContent = "Loading weather...";

        hourlyForecast.textContent = "Loading hourly forecast...";

        rainfallCards.textContent = "Loading rainfall summary...";

        const apiURL =
            `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,precipitation,rain,weather_code,wind_speed_10m&hourly=precipitation_probability,precipitation,rain,temperature_2m&forecast_days=4&timezone=Asia%2FKolkata`;

        const response = await fetch(apiURL);

        if (!response.ok) {
            throw new Error("Unable to fetch weather data");
        }

        const data = await response.json();

        weatherData = data;

        // Update current weather
        cityName.textContent = city;

        temperature.textContent =
            `${data.current.temperature_2m}°C`;

        weatherStatus.textContent =
            getWeatherDescription(data.current.weather_code);

        // Find current hour
        let currentIndex = data.hourly.time.indexOf(
            data.current.time
        );

        if (currentIndex === -1) {
            currentIndex = 0;
        }

        // Update current rain probability
        rainChance.textContent =
            `${data.hourly.precipitation_probability[currentIndex] ?? "--"}%`;

        // Display all forecast sections
        displayDateSelector(data);

        displayRainfallSummary(data);

        displayRainfallChart(data);

        console.log("RAINOVA weather data:", data);

    } catch (error) {

        console.error("Weather Error:", error);

        weatherStatus.textContent =
            "Unable to load weather information.";

        hourlyForecast.textContent =
            "Please try again later.";

        rainfallCards.textContent =
            "Unable to load rainfall summary.";

    }

}


// ==========================================
// SEARCH BUTTON
// ==========================================

searchBtn.addEventListener("click", searchCity);


// Search by pressing Enter
cityInput.addEventListener("keydown", function(event) {

    if (event.key === "Enter") {
        searchCity();
    }

});


// ==========================================
// MY LOCATION
// ==========================================

locationBtn.addEventListener("click", function() {

    if (!navigator.geolocation) {

        alert("Geolocation is not supported by your browser.");

        return;

    }

    locationBtn.textContent = "📍 Detecting Location...";

    navigator.geolocation.getCurrentPosition(

        async function(position) {

            const latitude = position.coords.latitude;

            const longitude = position.coords.longitude;

            await getWeather(latitude, longitude, "My Location");

            locationBtn.textContent = "📍 My Location";

        },

        function(error) {

            console.error("Location Error:", error);

            alert("Unable to access your location. Please allow location permission.");

            locationBtn.textContent = "📍 My Location";

        }

    );

});


// ==========================================
// START APPLICATION WITH CHENNAI WEATHER
// ==========================================

getWeather();


