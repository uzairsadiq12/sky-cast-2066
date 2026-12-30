import numpy as np
import pandas as pd

def summarize_daily_forecast(daily: dict) -> dict:
    """Summarize provider-supplied daily temperatures; does not predict new values."""
    frame = pd.DataFrame({
        "date": daily.get("time", []),
        "maximum": daily.get("temperature_2m_max", []),
        "minimum": daily.get("temperature_2m_min", [])
    })
    if frame.empty:
        return {"days": 0, "mean_max": None, "mean_min": None, "temperature_range": None}
    highs = pd.to_numeric(frame["maximum"], errors="coerce").to_numpy(dtype=float)
    lows = pd.to_numeric(frame["minimum"], errors="coerce").to_numpy(dtype=float)
    return {
        "days": int(len(frame)),
        "mean_max": round(float(np.nanmean(highs)), 1) if not np.isnan(highs).all() else None,
        "mean_min": round(float(np.nanmean(lows)), 1) if not np.isnan(lows).all() else None,
        "temperature_range": round(float(np.nanmax(highs) - np.nanmin(lows)), 1)
            if not np.isnan(highs).all() and not np.isnan(lows).all() else None
    }
