from app.services.intelligence import analyze

def test_analyze_returns_transparent_engine():
    result = analyze({"current": {}, "hourly": {}, "daily": {}})
    assert "rule-based" in result["engine"].lower()
    assert isinstance(result["insights"], list)
    assert "not official warnings" in result["disclaimer"].lower()
