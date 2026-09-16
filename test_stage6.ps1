# Stage 6 Verification Script: Weather and Rainfall Data Layer
$ErrorActionPreference = "Stop"

Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host "  STAGE 6: Weather & Rainfall Data Layer End-to-End Test  " -ForegroundColor Cyan
Write-Host "==========================================================" -ForegroundColor Cyan

# 1. Test Live Weather
Write-Host "`n[1/7] Testing GET /api/weather (Live Provider)..." -ForegroundColor Yellow
$liveWeather = Invoke-RestMethod -Uri "http://localhost:5000/api/weather" -Method Get
if ($liveWeather.success -and $liveWeather.data.temperatureC -ne $null -and $liveWeather.data.isDemo -eq $false) {
    Write-Host "  ✅ Live weather received successfully!" -ForegroundColor Green
    Write-Host "     City: $($liveWeather.data.location.city)"
    Write-Host "     Temp: $($liveWeather.data.temperatureC) C | Humidity: $($liveWeather.data.humidityPct)%"
    Write-Host "     Rainfall Rate: $($liveWeather.data.rainfallIntensity.rateMmPerHour) mm/hr ($($liveWeather.data.rainfallIntensity.category))"
    Write-Host "     Provider: $($liveWeather.data.provider)"
} else {
    Write-Host "  ❌ Failed live weather test: $($liveWeather | ConvertTo-Json)" -ForegroundColor Red
    exit 1
}

# 2. Test Demo Weather Fallback
Write-Host "`n[2/7] Testing GET /api/weather?demo=true (Transparent Demo Mode)..." -ForegroundColor Yellow
$demoWeather = Invoke-RestMethod -Uri "http://localhost:5000/api/weather?demo=true" -Method Get
if ($demoWeather.success -and $demoWeather.data.isDemo -eq $true -and $demoWeather.data.rainfallIntensity.category -eq "HEAVY") {
    Write-Host "  ✅ Demo weather fallback verified!" -ForegroundColor Green
    Write-Host "     isDemo: $($demoWeather.data.isDemo)"
    Write-Host "     Provider: $($demoWeather.data.provider)"
    Write-Host "     Notice: $($demoWeather.data.demoNotice)"
    Write-Host "     IMD Category: $($demoWeather.data.rainfallIntensity.label)"
} else {
    Write-Host "  ❌ Failed demo weather test: $($demoWeather | ConvertTo-Json)" -ForegroundColor Red
    exit 1
}

# 3. Test Live Rainfall
Write-Host "`n[3/7] Testing GET /api/rainfall (Live Provider)..." -ForegroundColor Yellow
$liveRainfall = Invoke-RestMethod -Uri "http://localhost:5000/api/rainfall" -Method Get
if ($liveRainfall.success -and $liveRainfall.data.currentRateMmHr -ne $null) {
    Write-Host "  ✅ Live rainfall endpoint verified!" -ForegroundColor Green
    Write-Host "     Current Rate: $($liveRainfall.data.currentRateMmHr) mm/hr"
    Write-Host "     Cumulative 1h: $($liveRainfall.data.cumulative1hMm) mm | 3h: $($liveRainfall.data.cumulative3hMm) mm"
    Write-Host "     IMD Category: $($liveRainfall.data.intensityCategory)"
} else {
    Write-Host "  ❌ Failed live rainfall test: $($liveRainfall | ConvertTo-Json)" -ForegroundColor Red
    exit 1
}

# 4. Test Demo Rainfall
Write-Host "`n[4/7] Testing GET /api/rainfall?demo=true (Demo Mode)..." -ForegroundColor Yellow
$demoRainfall = Invoke-RestMethod -Uri "http://localhost:5000/api/rainfall?demo=true" -Method Get
if ($demoRainfall.success -and $demoRainfall.data.isDemo -eq $true) {
    Write-Host "  ✅ Demo rainfall endpoint verified!" -ForegroundColor Green
    Write-Host "     Rate: $($demoRainfall.data.currentRateMmHr) mm/hr"
    Write-Host "     Cumulative 24h: $($demoRainfall.data.cumulative24hMm) mm"
    Write-Host "     Advisory: $($demoRainfall.data.imdAdvisory)"
} else {
    Write-Host "  ❌ Failed demo rainfall test" -ForegroundColor Red
    exit 1
}

# 5. Test Rainfall History (Recharts data feed)
Write-Host "`n[5/7] Testing GET /api/rainfall/history (24h Recharts Data Feed)..." -ForegroundColor Yellow
$history = Invoke-RestMethod -Uri "http://localhost:5000/api/rainfall/history?hours=24" -Method Get
if ($history.success -and $history.data.history.Count -gt 0) {
    Write-Host "  ✅ Rainfall history returned $($history.data.history.Count) hourly time-series points!" -ForegroundColor Green
    Write-Host "     Total 24h: $($history.data.total24hMm) mm | Peak: $($history.data.peakRainfallMm) mm/hr"
    Write-Host "     Sample Point: $($history.data.history[0].timeLabel) -> $($history.data.history[0].rainfallMm) mm"
} else {
    Write-Host "  ❌ Failed rainfall history test" -ForegroundColor Red
    exit 1
}

# 6. Test Demo Rainfall History
Write-Host "`n[6/7] Testing GET /api/rainfall/history?demo=true (Simulated Hydrograph)..." -ForegroundColor Yellow
$demoHistory = Invoke-RestMethod -Uri "http://localhost:5000/api/rainfall/history?demo=true&hours=24" -Method Get
if ($demoHistory.success -and $demoHistory.data.isDemo -eq $true -and $demoHistory.data.peakRainfallMm -gt 0) {
    Write-Host "  ✅ Demo rainfall history hydrograph verified!" -ForegroundColor Green
    Write-Host "     isDemo: $($demoHistory.data.isDemo)"
    Write-Host "     Simulated Peak: $($demoHistory.data.peakRainfallMm) mm/hr"
    Write-Host "     Total 24h: $($demoHistory.data.total24hMm) mm"
} else {
    Write-Host "  ❌ Failed demo rainfall history test" -ForegroundColor Red
    exit 1
}

# 7. Test Frontend Health
Write-Host "`n[7/7] Testing Frontend Server (http://localhost:5173)..." -ForegroundColor Yellow
$frontend = Invoke-WebRequest -Uri "http://localhost:5173" -Method Get -UseBasicParsing
if ($frontend.StatusCode -eq 200) {
    Write-Host "  ✅ Vite Frontend server is responsive (HTTP 200)!" -ForegroundColor Green
} else {
    Write-Host "  ❌ Frontend returned status $($frontend.StatusCode)" -ForegroundColor Red
    exit 1
}

Write-Host "`n==========================================================" -ForegroundColor Green
Write-Host "  STAGE 6 VERIFICATION COMPLETE: ALL 7 TESTS PASSED!     " -ForegroundColor Green
Write-Host "==========================================================" -ForegroundColor Green
