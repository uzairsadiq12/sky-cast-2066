def analyze(weather):
    current = weather.get("current", {})
    hourly = weather.get("hourly", {})
    daily = weather.get("daily", {})
    insights = []
    temps = hourly.get("temperature_2m", [])[:12]
    probs = hourly.get("precipitation_probability", [])[:12]
    winds = hourly.get("wind_speed_10m", [])[:12]
    times = hourly.get("time", [])[:12]
    if probs:
        peak = max(range(len(probs)), key=lambda i: probs[i] if probs[i] is not None else -1)
        probability = probs[peak]
        if probability is not None and probability >= 50:
            insights.append({"level": "warning", "title": "Rain may be likely",
                "detail": f"Peak precipitation probability in the next 12 hours is {probability}% around {times[peak]}."})
        else:
            insights.append({"level": "good", "title": "No high rain probability detected",
                "detail": "The next 12 hours do not show a precipitation probability of 50% or higher."})
    if len(temps) >= 2 and all(x is not None for x in (temps[0], temps[-1])):
        delta = round(temps[-1] - temps[0], 1)
        trend = "rise" if delta > 0.5 else "fall" if delta < -0.5 else "remain fairly steady"
        insights.append({"level": "info", "title": "Temperature trend",
                         "detail": f"Temperature is forecast to {trend} by about {abs(delta)}°C over the next 12 hours."})
    if winds:
        peak_wind = max((x for x in winds if x is not None), default=None)
        if peak_wind is not None and peak_wind >= 35:
            insights.append({"level": "warning", "title": "Strong wind period",
                             "detail": f"Forecast wind reaches {peak_wind} km/h within the next 12 hours."})
    if daily.get("temperature_2m_max") and daily.get("temperature_2m_min"):
        highs, lows = daily["temperature_2m_max"], daily["temperature_2m_min"]
        if highs and lows:
            insights.append({"level": "info", "title": "Daily outlook",
                "detail": f"Today's forecast range is {lows[0]}°C to {highs[0]}°C."})
    if not insights:
        insights.append({"level": "info", "title": "Forecast analysis",
                         "detail": "Not enough provider data is available to generate an insight right now."})
    return {"engine": "Transparent rule-based forecast analysis", "insights": insights,
            "disclaimer": "These are application-generated indicators based on forecast data, not official warnings or independent meteorological predictions."}
