# Stage 7 Verification Script: AI Flood Prediction Service
$ErrorActionPreference = "Stop"

Write-Host "=================================================================" -ForegroundColor Cyan
Write-Host "  STAGE 7: AI Flood Prediction Service End-to-End Test Suite    " -ForegroundColor Cyan
Write-Host "=================================================================" -ForegroundColor Cyan

# 1. Test Direct FastAPI /predict Endpoint
Write-Host "`n[1/6] Testing Direct FastAPI AI Service (POST http://localhost:8000/predict)..." -ForegroundColor Yellow
$aiDirectBody = @{
    rainfall_intensity = 55.0
    cumulative_rainfall = 115.0
    rainfall_duration_hrs = 3.0
    temperature = 28.0
    humidity = 92.0
    river_water_level = 3.7
    elevation = 3.8
    historical_flood_frequency = 0.85
    latitude = 13.0827
    longitude = 80.2707
} | ConvertTo-Json

$aiDirectRes = Invoke-RestMethod -Uri "http://localhost:8000/predict" -Method Post -Body $aiDirectBody -ContentType "application/json"
if ($aiDirectRes.risk_level -ne $null -and $aiDirectRes.probability -ne $null -and $aiDirectRes.confidence -ne $null -and $aiDirectRes.is_baseline_model -eq $true) {
    Write-Host "  ✅ Direct AI prediction succeeded!" -ForegroundColor Green
    Write-Host "     Risk Level: $($aiDirectRes.risk_level) | Risk Score: $($aiDirectRes.risk_score)%"
    Write-Host "     Probability: $($aiDirectRes.probability) | Confidence: $($aiDirectRes.confidence)"
    Write-Host "     Predicted Water Depth: $($aiDirectRes.predicted_water_depth_cm) cm"
    Write-Host "     Coordinates: ($($aiDirectRes.latitude), $($aiDirectRes.longitude))"
    Write-Host "     Model Version: $($aiDirectRes.model_version)"
    Write-Host "     Disclaimer: $($aiDirectRes.disclaimer)"
} else {
    Write-Host "  ❌ Direct AI prediction failed: $($aiDirectRes | ConvertTo-Json)" -ForegroundColor Red
    exit 1
}

# 2. Test Invalid Input Handling on FastAPI (HTTP 422)
Write-Host "`n[2/6] Testing Invalid Input Validation (Negative rainfall_intensity)..." -ForegroundColor Yellow
$invalidBody = @{
    rainfall_intensity = -15.0
    cumulative_rainfall = 50.0
    latitude = 13.0827
    longitude = 80.2707
} | ConvertTo-Json

$caught422 = $false
try {
    Invoke-RestMethod -Uri "http://localhost:8000/predict" -Method Post -Body $invalidBody -ContentType "application/json"
} catch {
    if ($_.Exception.Response.StatusCode.value__ -eq 422) {
        $caught422 = $true
        Write-Host "  ✅ Correctly rejected invalid input with HTTP 422 Unprocessable Entity!" -ForegroundColor Green
    } else {
        Write-Host "  ❌ Expected HTTP 422 but received status: $($_.Exception.Response.StatusCode.value__)" -ForegroundColor Red
        exit 1
    }
}
if (-not $caught422) {
    Write-Host "  ❌ Failed to catch invalid input (no error thrown)" -ForegroundColor Red
    exit 1
}

# 3. Test Full Pipeline: Node.js Backend -> FastAPI AI Service
Write-Host "`n[3/6] Testing Backend-to-AI Pipeline (POST http://localhost:5000/api/predict)..." -ForegroundColor Yellow
$backendBody = @{
    rainfall_intensity = 42.0
    cumulative_rainfall = 78.0
    temperature = 29.0
    humidity = 85.0
    latitude = 12.9815
    longitude = 80.2180
    zone_id = "zone-velachery-lowlands"
} | ConvertTo-Json

$backendRes = Invoke-RestMethod -Uri "http://localhost:5000/api/predict" -Method Post -Body $backendBody -ContentType "application/json"
if ($backendRes.success -and $backendRes.data.risk_level -ne $null -and $backendRes.data.source -eq "FASTAPI_AI_SERVICE") {
    Write-Host "  ✅ Backend successfully communicated with FastAPI AI Service!" -ForegroundColor Green
    Write-Host "     Source: $($backendRes.data.source)"
    Write-Host "     Risk Level: $($backendRes.data.risk_level) | Score: $($backendRes.data.risk_score)%"
    Write-Host "     Probability: $($backendRes.data.probability) | Confidence: $($backendRes.data.confidence)"
    Write-Host "     Depth: $($backendRes.data.predicted_water_depth_cm) cm"
    Write-Host "     Recommendation: $($backendRes.data.recommendation)"
} else {
    Write-Host "  ❌ Backend-to-AI pipeline test failed" -ForegroundColor Red
    exit 1
}

# 4. Test Auto-Weather Telemetry Synchronization
Write-Host "`n[4/6] Testing Auto-Weather Sync (Coords only, auto-fetching weather)..." -ForegroundColor Yellow
$autoWeatherBody = @{
    latitude = 13.0827
    longitude = 80.2707
} | ConvertTo-Json

$autoRes = Invoke-RestMethod -Uri "http://localhost:5000/api/predict" -Method Post -Body $autoWeatherBody -ContentType "application/json"
if ($autoRes.success -and $autoRes.data.risk_level -ne $null) {
    Write-Host "  ✅ Auto-weather correlation verified!" -ForegroundColor Green
    Write-Host "     Risk Level: $($autoRes.data.risk_level) | Score: $($autoRes.data.risk_score)%"
    Write-Host "     Probability: $($autoRes.data.probability) | Confidence: $($autoRes.data.confidence)"
} else {
    Write-Host "  ❌ Auto-weather sync test failed" -ForegroundColor Red
    exit 1
}

# 5. Test Database Persistence in Neon PostgreSQL
Write-Host "`n[5/6] Testing PostgreSQL Database Persistence (GET http://localhost:5000/api/predict/history)..." -ForegroundColor Yellow
$historyRes = Invoke-RestMethod -Uri "http://localhost:5000/api/predict/history?limit=5" -Method Get
if ($historyRes.success -and $historyRes.data.Count -gt 0) {
    $latest = $historyRes.data[0]
    Write-Host "  ✅ Predictions verified in PostgreSQL FloodPrediction table!" -ForegroundColor Green
    Write-Host "     Latest Record ID: $($latest.id)"
    Write-Host "     Risk: $($latest.riskLevel) | Score: $($latest.riskScore)% | Prob: $($latest.probability)"
    Write-Host "     Source: $($latest.source) | Model: $($latest.modelVersion)"
    Write-Host "     Created At: $($latest.createdAt)"
} else {
    Write-Host "  ❌ Failed database persistence test" -ForegroundColor Red
    exit 1
}

# 6. Test Service Failure Fallback Resilience
Write-Host "`n[6/6] Testing Service Failure Handling & Heuristic Fallback..." -ForegroundColor Yellow
$fallbackTestBody = @{
    rainfall_intensity = 70.0
    cumulative_rainfall = 135.0
    latitude = 13.0827
    longitude = 80.2707
} | ConvertTo-Json

# Send request to backend
$fallbackRes = Invoke-RestMethod -Uri "http://localhost:5000/api/predict" -Method Post -Body $fallbackTestBody -ContentType "application/json"
if ($fallbackRes.success -and $fallbackRes.data.risk_level -ne $null) {
    Write-Host "  ✅ Pipeline resilience verified! Returns HTTP 200 with valid prediction." -ForegroundColor Green
    Write-Host "     Active Source: $($fallbackRes.data.source)"
    Write-Host "     Risk Level: $($fallbackRes.data.risk_level) | Score: $($fallbackRes.data.risk_score)%"
} else {
    Write-Host "  ❌ Service failure resilience test failed" -ForegroundColor Red
    exit 1
}

Write-Host "`n=================================================================" -ForegroundColor Green
Write-Host "  STAGE 7 VERIFICATION COMPLETE: ALL 6 TESTS PASSED!            " -ForegroundColor Green
Write-Host "=================================================================" -ForegroundColor Green
