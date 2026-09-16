# Stage 8 Automated Verification Script
# Tests: AI Prediction -> Backend -> Neon PostgreSQL -> Map Integration & Risk Zones

$ErrorActionPreference = "Continue"

Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host "  STAGE 8 VERIFICATION: AI FLOOD PREDICTION & MAP SYSTEM" -ForegroundColor Cyan
Write-Host "==========================================================" -ForegroundColor Cyan

$baseUrl = "http://localhost:5000"
$aiUrl = "http://localhost:8000"
$passed = 0
$failed = 0

function Assert-Step($title, $condition) {
    if ($condition) {
        Write-Host "[PASS] $title" -ForegroundColor Green
        $global:passed++
    } else {
        Write-Host "[FAIL] $title" -ForegroundColor Red
        $global:failed++
    }
}

# 1. Verify FastAPI AI Service is alive
Write-Host "`n--- Step 1: Health check FastAPI AI Service ---" -ForegroundColor Yellow
try {
    $aiHealth = Invoke-RestMethod -Uri "$aiUrl/health" -Method Get -TimeoutSec 5
    Assert-Step "FastAPI AI service alive (status: $($aiHealth.status), models_loaded: $($aiHealth.models_loaded))" ($aiHealth.status -eq "healthy" -and $aiHealth.models_loaded -eq $true)
} catch {
    Assert-Step "FastAPI AI service alive" $false
}

# 2. Verify Node.js Backend is alive
Write-Host "`n--- Step 2: Health check Node.js Backend ---" -ForegroundColor Yellow
try {
    $backendHealth = Invoke-RestMethod -Uri "$baseUrl/health" -Method Get -TimeoutSec 5
    Assert-Step "Node.js Backend health check (status: $($backendHealth.status), db: $($backendHealth.database))" ($backendHealth.status -eq "healthy" -and $backendHealth.database -like "*PostgreSQL*")
} catch {
    Assert-Step "Node.js Backend health check" $false
}

# 3. Test GET /api/risk-zones (transformed map data)
Write-Host "`n--- Step 3: GET /api/risk-zones (Map-ready GeoJSON & AI Metrics) ---" -ForegroundColor Yellow
try {
    $zonesRes = Invoke-RestMethod -Uri "$baseUrl/api/risk-zones" -Method Get -TimeoutSec 5
    Assert-Step "GET /api/risk-zones returned success=true" ($zonesRes.success -eq $true)
    Assert-Step "Risk zones array contains monitored basins ($($zonesRes.count) zones)" ($zonesRes.count -gt 0)
    
    $firstZone = $zonesRes.data[0]
    Assert-Step "Zone has GeoJSON coordinates" ($null -ne $firstZone.polygonGeoJson.coordinates)
    Assert-Step "Zone includes AI probability and confidence" ($null -ne $firstZone.probability -and $null -ne $firstZone.confidence)
    $velacheryZoneId = $firstZone.id
} catch {
    Assert-Step "GET /api/risk-zones" $false
}

# 4. Test GET /api/risk-zones with risk_level filter
Write-Host "`n--- Step 4: GET /api/risk-zones?risk_level=HIGH (Risk Filter) ---" -ForegroundColor Yellow
try {
    $filteredZones = Invoke-RestMethod -Uri "$baseUrl/api/risk-zones?risk_level=HIGH" -Method Get -TimeoutSec 5
    Assert-Step "Filter /api/risk-zones?risk_level=HIGH returned success" ($filteredZones.success -eq $true)
    $allHigh = $true
    foreach ($z in $filteredZones.data) {
        if ($z.currentRiskLevel -ne "HIGH") { $allHigh = $false }
    }
    Assert-Step "All returned zones match filtered risk level HIGH" $allHigh
} catch {
    Assert-Step "Filter /api/risk-zones?risk_level=HIGH" $false
}

# 5. Test AI Prediction Pipeline: Weather/Rainfall -> Node.js -> FastAPI -> PostgreSQL -> RiskZone
Write-Host "`n--- Step 5: Trigger AI Prediction (POST /api/predict) ---" -ForegroundColor Yellow
try {
    $predPayload = @{
        latitude = 12.9815
        longitude = 80.2180
        rainfall_intensity = 95.0
        cumulative_rainfall = 140.0
        rainfall_duration_hrs = 2.5
        temperature = 27.5
        humidity = 92.0
        river_water_level = 2.4
        elevation = 3.5
        zone_id = $velacheryZoneId
        zone_name = "Velachery Catchment Basin"
    } | ConvertTo-Json

    $predRes = Invoke-RestMethod -Uri "$baseUrl/api/predict" -Method Post -Body $predPayload -ContentType "application/json" -TimeoutSec 10
    Assert-Step "POST /api/predict returned success" ($predRes.success -eq $true)
    Assert-Step "Prediction contains risk_level ($($predRes.data.risk_level))" ($null -ne $predRes.data.risk_level)
    Assert-Step "Prediction contains probability ($([math]::Round($predRes.data.probability * 100, 1))%)" ($predRes.data.probability -ge 0 -and $predRes.data.probability -le 1)
    Assert-Step "Prediction contains confidence ($([math]::Round($predRes.data.confidence * 100, 1))%)" ($predRes.data.confidence -ge 0 -and $predRes.data.confidence -le 1)
    Assert-Step "Prediction includes predicted water depth ($($predRes.data.predicted_water_depth_cm) cm)" ($predRes.data.predicted_water_depth_cm -ge 0)
    Assert-Step "Model transparently discloses baseline status" ($predRes.data.is_baseline_model -eq $true)
} catch {
    Assert-Step "Trigger AI Prediction" $false
}

# 6. Test GET /api/predictions (History & Storage)
Write-Host "`n--- Step 6: GET /api/predictions (History & DB Persistence) ---" -ForegroundColor Yellow
$testPredId = $null
try {
    $historyRes = Invoke-RestMethod -Uri "$baseUrl/api/predictions?limit=10" -Method Get -TimeoutSec 5
    Assert-Step "GET /api/predictions returned success" ($historyRes.success -eq $true)
    Assert-Step "Predictions list contains persisted records ($($historyRes.count) items)" ($historyRes.count -gt 0)
    if ($historyRes.count -gt 0) {
        $testPredId = $historyRes.data[0].id
    }
} catch {
    Assert-Step "GET /api/predictions" $false
}

# 7. Test GET /api/predictions/:id
Write-Host "`n--- Step 7: GET /api/predictions/:id ---" -ForegroundColor Yellow
if ($testPredId) {
    try {
        $singlePredRes = Invoke-RestMethod -Uri "$baseUrl/api/predictions/$testPredId" -Method Get -TimeoutSec 5
        Assert-Step "GET /api/predictions/:id returned correct prediction record" ($singlePredRes.success -eq $true -and $singlePredRes.data.id -eq $testPredId)
    } catch {
        Assert-Step "GET /api/predictions/:id" $false
    }
} else {
    Assert-Step "GET /api/predictions/:id skipped (no ID)" $false
}

# 8. Test Multiple Risk Levels: Low vs Extreme rainfall
Write-Host "`n--- Step 8: Multi-Level Classification Verification ---" -ForegroundColor Yellow
try {
    # Low rain scenario
    $lowPayload = @{
        latitude = 13.0827
        longitude = 80.2707
        rainfall_intensity = 1.2
        cumulative_rainfall = 2.0
        rainfall_duration_hrs = 0.5
        temperature = 31.0
        humidity = 55.0
        river_water_level = 0.4
        elevation = 15.0
    } | ConvertTo-Json
    $lowRes = Invoke-RestMethod -Uri "$baseUrl/api/predict" -Method Post -Body $lowPayload -ContentType "application/json" -TimeoutSec 5
    Assert-Step "Low rainfall scenario classified as LOW ($($lowRes.data.risk_level), prob: $([math]::Round($lowRes.data.probability * 100, 1))%)" ($lowRes.data.risk_level -eq "LOW")

    # Severe storm scenario
    $severePayload = @{
        latitude = 12.9815
        longitude = 80.2180
        rainfall_intensity = 135.0
        cumulative_rainfall = 210.0
        rainfall_duration_hrs = 4.0
        temperature = 25.0
        humidity = 98.0
        river_water_level = 3.8
        elevation = 2.0
    } | ConvertTo-Json
    $severeRes = Invoke-RestMethod -Uri "$baseUrl/api/predict" -Method Post -Body $severePayload -ContentType "application/json" -TimeoutSec 5
    Assert-Step "Extreme storm scenario classified as HIGH or CRITICAL ($($severeRes.data.risk_level), prob: $([math]::Round($severeRes.data.probability * 100, 1))%)" ($severeRes.data.risk_level -in @("HIGH", "CRITICAL"))
} catch {
    Assert-Step "Multi-Level Classification Verification" $false
}

# 9. Test API Error Handling
Write-Host "`n--- Step 9: Robust Error & Failure Handling ---" -ForegroundColor Yellow
try {
    # 400 Bad Request (missing coords)
    $badPayload = @{ rainfall_intensity = 50.0 } | ConvertTo-Json
    Invoke-RestMethod -Uri "$baseUrl/api/predict" -Method Post -Body $badPayload -ContentType "application/json"
    Assert-Step "Missing coordinates returns HTTP 400" $false
} catch {
    $code = [int]$_.Exception.Response.StatusCode
    Assert-Step "Missing coordinates returns HTTP 400 ($code)" ($code -eq 400)
}

try {
    # 422 Unprocessable Entity (out of range lat)
    $invPayload = @{ latitude = 150.0; longitude = 80.0 } | ConvertTo-Json
    Invoke-RestMethod -Uri "$baseUrl/api/predict" -Method Post -Body $invPayload -ContentType "application/json"
    Assert-Step "Out-of-range coordinates returns HTTP 422" $false
} catch {
    $code = [int]$_.Exception.Response.StatusCode
    Assert-Step "Out-of-range coordinates returns HTTP 422 ($code)" ($code -eq 422)
}

try {
    # 404 Not Found on invalid prediction ID
    Invoke-RestMethod -Uri "$baseUrl/api/predictions/non-existent-uuid-999" -Method Get
    Assert-Step "Non-existent prediction ID returns HTTP 404" $false
} catch {
    $code = [int]$_.Exception.Response.StatusCode
    Assert-Step "Non-existent prediction ID returns HTTP 404 ($code)" ($code -eq 404)
}

# Summary
Write-Host "`n==========================================================" -ForegroundColor Cyan
Write-Host "  STAGE 8 VERIFICATION SUMMARY: $passed PASSED, $failed FAILED" -ForegroundColor $(if ($failed -eq 0) { "Green" } else { "Red" })
Write-Host "==========================================================" -ForegroundColor Cyan

if ($failed -gt 0) {
    exit 1
} else {
    exit 0
}
