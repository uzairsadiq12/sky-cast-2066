import time
import httpx
from ..config import CACHE_TTL_SECONDS

GEO_URL = "https://geocoding-api.open-meteo.com/v1/search"
FORECAST_URL = "https://api.open-meteo.com/v1/forecast"
ARCHIVE_URL = "https://archive-api.open-meteo.com/v1/archive"
_cache = {}

async def _get_json(url, params):
    key = (url, tuple(sorted((k, str(v)) for k, v in params.items())))
    now = time.time()
    cached = _cache.get(key)
    if cached and now - cached[0] < CACHE_TTL_SECONDS:
        return cached[1]
    async with httpx.AsyncClient(timeout=20, headers={"User-Agent": "SkyCast2066/1.0"}) as client:
        response = await client.get(url, params=params)
        response.raise_for_status()
        data = response.json()
    _cache[key] = (now, data)
    return data

async def geocode(city):
    data = await _get_json(GEO_URL, {"name": city, "count": 1, "language": "en", "format": "json"})
    results = data.get("results") or []
    if not results:
        raise ValueError(f"No location found for '{city}'. Try another city name.")
    p = results[0]
    return {"name": p["name"], "country": p.get("country", ""), "admin1": p.get("admin1", ""),
            "latitude": p["latitude"], "longitude": p["longitude"], "timezone": p.get("timezone", "auto")}

CURRENT = ["temperature_2m", "relative_humidity_2m", "apparent_temperature", "is_day",
           "precipitation", "rain", "showers", "snowfall", "weather_code", "cloud_cover",
           "pressure_msl", "surface_pressure", "wind_speed_10m", "wind_direction_10m", "wind_gusts_10m"]
HOURLY = ["temperature_2m", "relative_humidity_2m", "precipitation_probability", "precipitation",
          "rain", "weather_code", "cloud_cover", "wind_speed_10m", "wind_direction_10m",
          "wind_gusts_10m", "visibility", "uv_index"]
DAILY = ["weather_code", "temperature_2m_max", "temperature_2m_min", "sunrise", "sunset",
         "uv_index_max", "precipitation_sum", "rain_sum", "precipitation_probability_max",
         "wind_speed_10m_max", "wind_gusts_10m_max"]

async def get_weather(city):
    place = await geocode(city)
    params = {"latitude": place["latitude"], "longitude": place["longitude"], "timezone": place["timezone"],
              "current": ",".join(CURRENT), "hourly": ",".join(HOURLY), "daily": ",".join(DAILY),
              "forecast_days": 7, "wind_speed_unit": "kmh"}
    data = await _get_json(FORECAST_URL, params)
    return {"location": place, "current": data.get("current", {}), "hourly": data.get("hourly", {}),
            "daily": data.get("daily", {}), "units": {"temperature": "°C", "wind": "km/h", "precipitation": "mm"},
            "timezone": data.get("timezone", place["timezone"]), "source": "Open-Meteo"}

async def get_forecast(city, days=7):
    days = max(1, min(int(days), 16))
    place = await geocode(city)
    data = await _get_json(FORECAST_URL, {"latitude": place["latitude"], "longitude": place["longitude"],
        "timezone": place["timezone"], "current": ",".join(CURRENT), "hourly": ",".join(HOURLY),
        "daily": ",".join(DAILY), "forecast_days": min(days, 16), "wind_speed_unit": "kmh"})
    return {"location": place, "current": data.get("current", {}), "hourly": data.get("hourly", {}),
            "daily": data.get("daily", {}), "timezone": data.get("timezone", place["timezone"]), "source": "Open-Meteo"}

async def get_history(city, start, end):
    place = await geocode(city)
    data = await _get_json(ARCHIVE_URL, {"latitude": place["latitude"], "longitude": place["longitude"],
        "start_date": start, "end_date": end, "timezone": place["timezone"],
        "daily": "temperature_2m_max,temperature_2m_min,precipitation_sum,wind_speed_10m_max"})
    return {"location": place, "daily": data.get("daily", {}), "source": "Open-Meteo Historical Archive"}

async def get_radar_metadata():
    # RainViewer public radar metadata; no synthetic radar frames are generated.
    return await _get_json("https://api.rainviewer.com/public/weather-maps.json", {})
