
const input = document.querySelector("#cityInput");
const btn = document.querySelector("#searchBtn");
const loader = document.querySelector("#loader");
const result = document.querySelector("#result");
const errorBox = document.querySelector("#error");

const elCity = document.querySelector("#cityName");
const elTemp = document.querySelector("#temperature");
const elText = document.querySelector("#weatherText");
const elEmoji = document.querySelector("#weatherEmoji");
const elWind = document.querySelector("#wind");
const elHum = document.querySelector("#humidity");
const elTZ = document.querySelector("#timezone");
const elUpd = document.querySelector("#updated");
const elForecast = document.querySelector("#forecast");

const elAdvice = document.querySelector("#adviceBox");
const favCheckbox = document.querySelector("#favCheckbox");
const favoritesBar = document.querySelector("#favoritesBar");
const cityImageWrap = document.querySelector("#cityImageWrap");
const cityImage = document.querySelector("#cityImage");

const WEATHER = {
  0: { text: "Ясно", emoji: "☀️" },
  1: { text: "Преимущественно ясно", emoji: "🌤️" },
  2: { text: "Переменная облачность", emoji: "⛅" },
  3: { text: "Пасмурно", emoji: "☁️" },
  45: { text: "Туман", emoji: "🌫️" },
  48: { text: "Изморозь", emoji: "🌫️" },
  51: { text: "Лёгкая морось", emoji: "🌦️" },
  53: { text: "Морось", emoji: "🌦️" },
  55: { text: "Сильная морось", emoji: "🌧️" },
  61: { text: "Лёгкий дождь", emoji: "🌦️" },
  63: { text: "Дождь", emoji: "🌧️" },
  65: { text: "Ливень", emoji: "🌧️" },
  71: { text: "Снег", emoji: "🌨️" },
  73: { text: "Снегопад", emoji: "❄️" },
  75: { text: "Сильный снег", emoji: "❄️" },
  80: { text: "Ливневый дождь", emoji: "🌧️" },
  95: { text: "Гроза", emoji: "⛈️" }
};

let currentCityName = "";

let favorites = JSON.parse(
  localStorage.getItem("weather_favorites") || "[]"
);

// Поиск города

btn.addEventListener("click", () => {
  const city = input.value.trim();

  if (!city) {
    showError("Введите название города");
    return;
  }

  loadByCity(city);
});

// Enter

input.addEventListener("keydown", (e) => {
  if (e.key === "Enter") btn.click();
});

// Фото города

async function loadCityImage(cityName) {
  cityImageWrap.classList.add("hidden");
  cityImage.removeAttribute("src");

  try {
    const ruUrl = `https://ru.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(cityName)}`;

    let res = await fetch(ruUrl);

    if (!res.ok) {
      const enUrl = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(cityName)}`;
      res = await fetch(enUrl);
    }

    if (!res.ok) return;

    const data = await res.json();

    const imgSrc = data?.originalimage?.source || data?.thumbnail?.source;

    if (imgSrc) {
      cityImage.src = imgSrc;
      cityImage.alt = `Фото: ${cityName}`;
      cityImageWrap.classList.remove("hidden");
    }

  } catch {
    cityImageWrap.classList.add("hidden");
  }
}

// Избранное

favCheckbox.addEventListener("change", () => {
  if (!currentCityName) return;

  if (favCheckbox.checked) {
    if (!favorites.includes(currentCityName)) {
      favorites.push(currentCityName);
    }
  } else {
    favorites = favorites.filter((c) => c !== currentCityName);
  }

  localStorage.setItem(
    "weather_favorites",
    JSON.stringify(favorites)
  );

  renderFavorites();
});

function renderFavorites() {
  favoritesBar.innerHTML = "";

  if (favorites.length === 0) {
    favoritesBar.classList.add("hidden");
    return;
  }

  favoritesBar.classList.remove("hidden");

  favorites.forEach((city) => {
    const chip = document.createElement("button");

    chip.className = "fav-chip";
    chip.textContent = `⭐ ${city}`;

    chip.addEventListener("click", () => {
      input.value = city;
      loadByCity(city);
    });

    favoritesBar.appendChild(chip);
  });
}

// Совет по одежде

function getAdvice(temp, code, wind) {
  let clothes = "";

  if (temp < 0) {
    clothes = "Наденьте тёплую зимнюю куртку, шапку, шарф и перчатки.";
  } else if (temp < 10) {
    clothes = "Подойдёт демисезонная куртка или пальто и свитер.";
  } else if (temp < 18) {
    clothes = "Наденьте толстовку, ветровку или лёгкую куртку.";
  } else if (temp < 25) {
    clothes = "Комфортно в футболке или рубашке с длинным рукавом.";
  } else {
    clothes = "Жарко — выбирайте лёгкую одежду, головной убор и воду.";
  }

  if (wind >= 10) {
    clothes += " На улице сильный ветер, лучше выбрать непродуваемую одежду.";
  }

  const rainCodes = [51, 53, 55, 61, 63, 65, 80, 95];
  const snowCodes = [71, 73, 75];

  let umbrella = "Зонт не понадобится.";

  if (rainCodes.includes(code)) {
    umbrella = "☔ Возьмите зонт или дождевик!";
  } else if (snowCodes.includes(code)) {
    umbrella = "❄️ Идёт снег — пригодится капюшон.";
  }

  return `<strong>Совет:</strong> ${clothes} ${umbrella}`;
}

// Загрузка погоды

async function loadByCity(city) {
  try {
    toggleLoading(true);
    hideError();

    const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=ru&format=json`;

    const geoRes = await fetch(geoUrl);

    if (!geoRes.ok) {
      throw new Error("Ошибка геокодинга");
    }

    const geoData = await geoRes.json();
    const place = geoData?.results?.[0];

    if (!place) {
      throw new Error("Город не найден");
    }

    const wUrl = `https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto`;

    const wRes = await fetch(wUrl);

    if (!wRes.ok) {
      throw new Error("Не удалось получить погоду");
    }

    const wData = await wRes.json();

    renderCurrent(place, wData.current, wData.timezone);
    renderForecast(wData.daily);

    loadCityImage(place.name);

  } catch (err) {
    showError(err.message || "Что-то пошло не так");
  } finally {
    toggleLoading(false);
  }
}

// Текущая погода

function renderCurrent(place, current, tz) {
  const label = `${place.name}${place.country ? ", " + place.country : ""}`;

  const code = current?.weather_code;
  const temp = current?.temperature_2m;
  const wind = current?.wind_speed_10m;

  const wm = WEATHER[code] || {
    text: "Неизвестно",
    emoji: "❔"
  };

  currentCityName = place.name;

  favCheckbox.checked = favorites.includes(currentCityName);

  elCity.textContent = label;

  elTemp.textContent = temp != null
    ? Math.round(temp) + "°C"
    : "—";

  elText.textContent = wm.text;
  elEmoji.textContent = wm.emoji;

  elWind.textContent = wind ?? "—";
  elHum.textContent = current?.relative_humidity_2m ?? "—";

  elTZ.textContent = tz ?? place?.timezone ?? "—";

  elUpd.textContent = new Date().toLocaleString();

  if (temp != null) {
    elAdvice.innerHTML = getAdvice(temp, code, wind ?? 0);
    elAdvice.classList.remove("hidden");
  } else {
    elAdvice.classList.add("hidden");
  }

  result.classList.remove("hidden");
}

// Прогноз на 5 дней

function renderForecast(daily) {
  elForecast.innerHTML = "";

  if (!daily?.time?.length) return;

  const daysCount = Math.min(daily.time.length, 5);

  for (let i = 0; i < daysCount; i++) {
    const date = daily.time[i];

    const code = daily.weather_code?.[i];
    const tmax = daily.temperature_2m_max?.[i];
    const tmin = daily.temperature_2m_min?.[i];

    const wm = WEATHER[code] || {
      text: "—",
      emoji: "❔"
    };

    const div = document.createElement("div");

    div.className = "card-day";

    div.innerHTML = `
      <div class="date">${new Date(date).toLocaleDateString()}</div>
      <div class="emoji">${wm.emoji}</div>
      <div class="text">${wm.text}</div>
      <div class="temps">${Math.round(tmin)}° / ${Math.round(tmax)}°</div>
    `;

    elForecast.appendChild(div);
  }
}

// Загрузка

function toggleLoading(v) {
  loader.classList.toggle("hidden", !v);

  if (v) {
    result.classList.add("hidden");
  }
}

// Ошибки

function showError(msg) {
  errorBox.textContent = msg;
  errorBox.classList.remove("hidden");
  result.classList.remove("hidden");
}

function hideError() {
  errorBox.textContent = "";
  errorBox.classList.add("hidden");
}

// Запуск программы

renderFavorites();
loadByCity("Bishkek");
