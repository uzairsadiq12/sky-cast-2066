# SKYCAST 2066 — Weather Intelligence Platform

A Python 3.11 + FastAPI weather dashboard using live Open-Meteo weather, forecast, geocoding and historical archive endpoints.

## Requirements
- Windows 10/11
- Python 3.11 (64-bit recommended)
- Internet connection for live weather data

## Run on Windows
1. Extract `SkyCast2066_Premium.zip`.
2. Open the extracted `SkyCast2066` folder.
3. Double-click `setup.bat` and wait for installation.
4. Double-click `run.bat`.
5. Open http://127.0.0.1:8000

To stop the server, close the run window or use `stop.bat`.

## API documentation
While the server is running, open http://127.0.0.1:8000/docs

## Main API endpoints
- `GET /api/health`
- `GET /api/weather?city=Bahawalpur`
- `GET /api/forecast?city=Bahawalpur&days=7`
- `GET /api/history?city=Bahawalpur&start=2025-01-01&end=2025-01-07`
- `GET /api/compare?cities=Bahawalpur,Lahore,Karachi`
- `GET /api/insights?city=Bahawalpur`
- `GET /api/radar` (RainViewer radar metadata when provider is available)
- `GET /api/favorites`
- `POST /api/favorites`

## Data and honesty notes
- Weather, forecast, geocoding and historical values are fetched from Open-Meteo.
- Forecast length is limited by the provider's supported forecast horizon; the UI does not invent unsupported dates.
- The intelligence panel uses transparent rule-based analysis of provider data. It is not an independently trained meteorological model.
- Radar metadata is retrieved from RainViewer. Radar imagery availability depends on that provider and is clearly marked as radar imagery; the Leaflet map does not fabricate radar.
- Official government warning feeds are not universally available through the selected free data provider. Application risk indicators are not official warnings.
- Historical archive availability may be delayed and depends on provider coverage.
- Internet access is required for data and CDN-hosted frontend libraries.

## Architecture
`app/main.py` serves the frontend and API. `app/api/` contains route handlers, `app/services/` contains provider and analysis logic, `app/database.py` manages SQLite favorites, and `app/static/` contains the responsive frontend.
