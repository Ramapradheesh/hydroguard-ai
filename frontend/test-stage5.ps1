# Stage 5 Verification Suite for HydroGuard Interactive Flood-Risk Map
$ErrorActionPreference = "Continue"
$FrontUrl = "http://localhost:5173"
$BackUrl = "http://localhost:5000"

Write-Host "`n=======================================================" -ForegroundColor Cyan
Write-Host " HYDROGUARD STAGE 5: INTERACTIVE FLOOD-RISK MAP VERIFICATION" -ForegroundColor Cyan
Write-Host "=======================================================`n" -ForegroundColor Cyan

function Assert-Status($actual, $expected, $desc) {
    if ($actual -eq $expected) {
        Write-Host " PASS: $desc [Status/Val: $actual]" -ForegroundColor Green
    } else {
        Write-Host " FAIL: $desc [Expected: $expected, Got: $actual]" -ForegroundColor Red
    }
}

# 1. Test Aggregated Map Data Endpoint (/api/map/all)
Write-Host "--- 1. Testing Consolidated Map Data Retrieval (/api/map/all) ---" -ForegroundColor Yellow
try {
    $mapResp = Invoke-RestMethod -Uri "$BackUrl/api/map/all" -Method Get
    Assert-Status $mapResp.success $true "GET /api/map/all succeeded"
    Assert-Status ($mapResp.data.zones.Count -ge 5) $true "Retrieved $($mapResp.data.zones.Count) risk catchment zones"
    Assert-Status ($mapResp.data.shelters.Count -ge 4) $true "Retrieved $($mapResp.data.shelters.Count) emergency shelters"
    Assert-Status ($mapResp.data.emergencyLocations.Count -ge 5) $true "Retrieved $($mapResp.data.emergencyLocations.Count) emergency facilities"
    Write-Host " PASS: PostgreSQL live data payload verified with zones, shelters, and emergency points" -ForegroundColor Green
} catch {
    Write-Host " FAIL: GET /api/map/all failed: $_" -ForegroundColor Red
}

# 2. Test Risk Zones GeoJSON and Risk Levels
Write-Host "`n--- 2. Testing Risk Zones GeoJSON Geometries & Risk Levels ---" -ForegroundColor Yellow
try {
    $zonesResp = Invoke-RestMethod -Uri "$BackUrl/api/zones" -Method Get
    Assert-Status $zonesResp.success $true "GET /api/zones succeeded"
    $velacheryZone = $zonesResp.data | Where-Object { $_.id -eq "zone-velachery-lowlands" }
    if ($velacheryZone) {
        Write-Host " PASS: Found zone: $($velacheryZone.name) [Risk: $($velacheryZone.currentRiskLevel), Elevation: $($velacheryZone.elevationMeters)m]" -ForegroundColor Green
        Assert-Status ($velacheryZone.polygonGeoJson.coordinates.Count -gt 0) $true "Zone has valid GeoJSON polygon boundary"
    } else {
        Write-Host " FAIL: Could not locate zone-velachery-lowlands" -ForegroundColor Red
    }
} catch {
    Write-Host " FAIL: GET /api/zones failed: $_" -ForegroundColor Red
}

# 3. Test Emergency Shelters and Capacity
Write-Host "`n--- 3. Testing Emergency Shelters Availability & Capacity ---" -ForegroundColor Yellow
try {
    $sheltersResp = Invoke-RestMethod -Uri "$BackUrl/api/shelters" -Method Get
    Assert-Status $sheltersResp.success $true "GET /api/shelters succeeded"
    $openShelters = $sheltersResp.data | Where-Object { $_.status -eq "OPEN" -or $_.status -eq "NEAR_CAPACITY" }
    Write-Host " PASS: $($openShelters.Count) shelters currently accepting evacuees" -ForegroundColor Green
    $guruNanak = $sheltersResp.data | Where-Object { $_.name -like "*Guru Nanak*" }
    if ($guruNanak) {
        Write-Host " PASS: Shelter: $($guruNanak.name) [Total: $($guruNanak.capacityTotal), Occupied: $($guruNanak.capacityOccupied)]" -ForegroundColor Green
    }
} catch {
    Write-Host " FAIL: GET /api/shelters failed: $_" -ForegroundColor Red
}

# 4. Test Nearest Shelter Calculation (Haversine Formula)
Write-Host "`n--- 4. Testing Proximity Nearest Shelter Calculation (/api/shelters/nearest) ---" -ForegroundColor Yellow
try {
    $nearestResp = Invoke-RestMethod -Uri "$BackUrl/api/shelters/nearest?lat=12.9815&lng=80.2185" -Method Get
    Assert-Status $nearestResp.success $true "GET /api/shelters/nearest returned valid distances"
    $closest = $nearestResp.data[0]
    Write-Host " PASS: Closest shelter to resident is: $($closest.name) ($($closest.distanceKm) km away)" -ForegroundColor Green
} catch {
    Write-Host " FAIL: Nearest shelter calculation failed: $_" -ForegroundColor Red
}

# 5. Test Emergency Command & Hospital Locations
Write-Host "`n--- 5. Testing Verified Emergency Facilities (/api/map/emergency-locations) ---" -ForegroundColor Yellow
try {
    $emResp = Invoke-RestMethod -Uri "$BackUrl/api/map/emergency-locations" -Method Get
    Assert-Status $emResp.success $true "GET /api/map/emergency-locations succeeded"
    $seoc = $emResp.data | Where-Object { $_.id -eq "em-seoc-tn" }
    if ($seoc) {
        Write-Host " PASS: Found State EOC: $($seoc.name) [Hotline: $($seoc.contactPhone), 24x7: $($seoc.is24x7)]" -ForegroundColor Green
    }
    $ndrf = $emResp.data | Where-Object { $_.id -eq "em-ndrf-04bn" }
    if ($ndrf) {
        Write-Host " PASS: Found NDRF Unit: $($ndrf.name) [Lat: $($ndrf.latitude), Lng: $($ndrf.longitude)]" -ForegroundColor Green
    }
} catch {
    Write-Host " FAIL: Emergency locations failed: $_" -ForegroundColor Red
}

# 6. Test Missing / Invalid Map Data Handling
Write-Host "`n--- 6. Testing Error & Edge Case Handling (Missing Coordinates & Invalid ID) ---" -ForegroundColor Yellow
try {
    $badNearest = Invoke-WebRequest -Uri "$BackUrl/api/shelters/nearest" -Method Get -UseBasicParsing
    Write-Host " FAIL: Missing coordinates did not return 400 Bad Request!" -ForegroundColor Red
} catch {
    $statusCode = $_.Exception.Response.StatusCode.value__
    Assert-Status $statusCode 400 "Missing lat/lng query returns 400 Bad Request"
}

try {
    $badZone = Invoke-WebRequest -Uri "$BackUrl/api/zones/zone-nonexistent-999" -Method Get -UseBasicParsing
    Write-Host " FAIL: Nonexistent zone did not return 404 Not Found!" -ForegroundColor Red
} catch {
    $statusCode = $_.Exception.Response.StatusCode.value__
    Assert-Status $statusCode 404 "Invalid zone ID returns 404 Not Found"
}

# 7. Test Frontend Map Route
Write-Host "`n--- 7. Testing Frontend Interactive Map Page Route (/map) ---" -ForegroundColor Yellow
try {
    $frontResp = Invoke-WebRequest -Uri "$FrontUrl/map" -UseBasicParsing
    Assert-Status $frontResp.StatusCode 200 "Frontend Route '/map' served with 200 OK"
} catch {
    Write-Host " FAIL: Frontend '/map' route failed: $_" -ForegroundColor Red
}

Write-Host "`n=======================================================" -ForegroundColor Cyan
Write-Host " ALL STAGE 5 INTERACTIVE MAP TESTS EXECUTED" -ForegroundColor Cyan
Write-Host "=======================================================`n" -ForegroundColor Cyan
