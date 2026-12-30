from fastapi import APIRouter, HTTPException, Depends, Query
from sqlalchemy.orm import Session
from datetime import date, timedelta
from ..database import SessionLocal, Favorite
from ..services.weather import get_weather, get_forecast, get_history, get_radar_metadata
from ..services.intelligence import analyze

router = APIRouter(prefix="/api")

def db_session():
    db = SessionLocal()
    try: yield db
    finally: db.close()

@router.get("/health")
async def health():
    return {"status": "ok", "application": "SKYCAST 2066"}

@router.get("/weather")
async def weather(city: str = "Bahawalpur"):
    try: return await get_weather(city)
    except Exception as e: raise HTTPException(status_code=502, detail=str(e))

@router.get("/forecast")
async def forecast(city: str = "Bahawalpur", days: int = Query(7, ge=1, le=16)):
    try: return await get_forecast(city, days)
    except Exception as e: raise HTTPException(status_code=502, detail=str(e))

@router.get("/history")
async def history(city: str = "Bahawalpur", start: date = date.today()-timedelta(days=30),
                  end: date = date.today()-timedelta(days=1)):
    if end < start: raise HTTPException(status_code=400, detail="End date must be on or after start date.")
    if (end-start).days > 365: raise HTTPException(status_code=400, detail="Choose a range of 365 days or less.")
    try: return await get_history(city, start.isoformat(), end.isoformat())
    except Exception as e: raise HTTPException(status_code=502, detail=str(e))

@router.get("/insights")
async def insights(city: str = "Bahawalpur"):
    try: return analyze(await get_weather(city))
    except Exception as e: raise HTTPException(status_code=502, detail=str(e))

@router.get("/compare")
async def compare(cities: str = "Bahawalpur,Lahore,Karachi"):
    names = [x.strip() for x in cities.split(",") if x.strip()][:5]
    results = []
    for name in names:
        try:
            w = await get_weather(name)
            c = w["current"]
            results.append({"location": w["location"], "temperature": c.get("temperature_2m"),
                "condition_code": c.get("weather_code"), "humidity": c.get("relative_humidity_2m"),
                "wind": c.get("wind_speed_10m"), "precipitation": c.get("precipitation")})
        except Exception as e: results.append({"city": name, "error": str(e)})
    return {"cities": results, "source": "Open-Meteo"}

@router.get("/radar")
async def radar():
    try: return await get_radar_metadata()
    except Exception as e: raise HTTPException(status_code=502, detail=f"Radar provider unavailable: {e}")

@router.get("/favorites")
def favorites(db: Session = Depends(db_session)):
    return {"favorites": [x.city for x in db.query(Favorite).order_by(Favorite.city).all()]}

@router.post("/favorites")
def add_favorite(payload: dict, db: Session = Depends(db_session)):
    city = str(payload.get("city", "")).strip()
    if not city or len(city) > 120: raise HTTPException(status_code=400, detail="Enter a valid city.")
    existing = db.query(Favorite).filter_by(city=city).first()
    if not existing:
        db.add(Favorite(city=city)); db.commit()
    return {"favorites": [x.city for x in db.query(Favorite).order_by(Favorite.city).all()]}

@router.delete("/favorites/{city}")
def delete_favorite(city: str, db: Session = Depends(db_session)):
    db.query(Favorite).filter(Favorite.city == city).delete()
    db.commit()
    return {"favorites": [x.city for x in db.query(Favorite).order_by(Favorite.city).all()]}
