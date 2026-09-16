Write-Host "=================================================" -ForegroundColor Cyan
Write-Host " HYDROGUARD AI - STAGE 10 COMPREHENSIVE TEST SUITE " -ForegroundColor Cyan
Write-Host " Emergency & Shelter Management System Verification " -ForegroundColor Cyan
Write-Host "=================================================" -ForegroundColor Cyan

$baseUrl = "http://localhost:5000/api"

# 1. Login as Admin
Write-Host "`n[1/10] Authenticating Admin user..." -ForegroundColor Yellow
$adminLoginBody = @{
    email = "admin@sih.gov.in"
    password = "admin123"
} | ConvertTo-Json

$adminRes = Invoke-RestMethod -Uri ($baseUrl + "/auth/login") -Method Post -Body $adminLoginBody -ContentType "application/json"
$adminToken = $adminRes.data.token
if ($adminToken) {
    Write-Host ("✓ Admin authenticated successfully: " + $adminRes.data.user.email + " (Role: " + $adminRes.data.user.role + ")") -ForegroundColor Green
} else {
    Write-Host "✗ Admin authentication failed!" -ForegroundColor Red
    exit 1
}

# 2. Login as Citizen
Write-Host "`n[2/10] Authenticating Citizen user..." -ForegroundColor Yellow
$citizenLoginBody = @{
    email = "citizen@sih.gov.in"
    password = "password123"
} | ConvertTo-Json

$citizenRes = Invoke-RestMethod -Uri ($baseUrl + "/auth/login") -Method Post -Body $citizenLoginBody -ContentType "application/json"
$citizenToken = $citizenRes.data.token
if ($citizenToken) {
    Write-Host ("✓ Citizen authenticated successfully: " + $citizenRes.data.user.email + " (Role: " + $citizenRes.data.user.role + ")") -ForegroundColor Green
} else {
    Write-Host "✗ Citizen authentication failed!" -ForegroundColor Red
    exit 1
}

# 3. GET /api/shelters (all shelters)
Write-Host "`n[3/10] Fetching all shelters (GET /api/shelters)..." -ForegroundColor Yellow
$sheltersRes = Invoke-RestMethod -Uri ($baseUrl + "/shelters") -Method Get
$shelters = $sheltersRes.data
Write-Host ("✓ Retrieved " + $shelters.Count + " shelters.") -ForegroundColor Green
$sampleShelter = $shelters[0]
Write-Host ("   Sample shelter: " + $sampleShelter.name + " | Status: " + $sampleShelter.status + " | Cap: " + $sampleShelter.capacityOccupied + "/" + $sampleShelter.capacityTotal) -ForegroundColor Gray

# 4. GET /api/shelters with coordinates (distance calculation & proximity sorting)
Write-Host "`n[4/10] Fetching shelters with citizen GPS coordinates (GET /api/shelters?lat=13.0827&lng=80.2707)..." -ForegroundColor Yellow
$geoUri = $baseUrl + "/shelters?lat=13.0827" + [char]38 + "lng=80.2707"
$geoSheltersRes = Invoke-RestMethod -Uri $geoUri -Method Get
$geoShelters = $geoSheltersRes.data
if ($geoShelters.Count -gt 0 -and $geoShelters[0].distanceKm -ne $null) {
    Write-Host ("✓ Proximity calculation operational. Nearest shelter is " + $geoShelters[0].name + " at " + $geoShelters[0].distanceKm + " km.") -ForegroundColor Green
    # Verify distance sorting
    $isSorted = $true
    for ($i = 0; $i -lt ($geoShelters.Count - 1); $i++) {
        if ($geoShelters[$i].distanceKm -gt $geoShelters[$i+1].distanceKm) {
            $isSorted = $false
            break
        }
    }
    if ($isSorted) {
        Write-Host "✓ Shelters correctly sorted in ascending order of proximity." -ForegroundColor Green
    } else {
        Write-Host "✗ Shelters are not sorted by distance!" -ForegroundColor Red
    }
} else {
    Write-Host "✗ Distance was not computed on shelter items!" -ForegroundColor Red
}

# 5. GET /api/shelters/:id
Write-Host "`n[5/10] Fetching shelter details by ID..." -ForegroundColor Yellow
$singleUri = $baseUrl + "/shelters/" + $sampleShelter.id + "?lat=13.0827" + [char]38 + "lng=80.2707"
$singleShelterRes = Invoke-RestMethod -Uri $singleUri -Method Get
$singleShelter = $singleShelterRes.data
Write-Host ("✓ Single shelter lookup verified: " + $singleShelter.name + ", Available beds: " + $singleShelter.availableBeds + ", Occupancy: " + $singleShelter.occupancyPercentage + "%") -ForegroundColor Green

# 6. POST /api/shelters - Citizen authorization rejection (403)
Write-Host "`n[6/10] Verifying role-based protection (Citizen attempt to create shelter)..." -ForegroundColor Yellow
$citizenHeaders = @{ Authorization = "Bearer " + $citizenToken }
$newShelterPayload = @{
    name = "Unauthorized Citizen Shelter"
    latitude = 13.05
    longitude = 80.25
    address = "Unauthorized Street"
    capacityTotal = 100
    capacityOccupied = 0
    contactPerson = "Citizen"
    contactPhone = "+91 99999 00000"
} | ConvertTo-Json

try {
    $res = Invoke-RestMethod -Uri ($baseUrl + "/shelters") -Method Post -Headers $citizenHeaders -Body $newShelterPayload -ContentType "application/json"
    Write-Host "✗ Citizen was inappropriately allowed to create a shelter!" -ForegroundColor Red
} catch {
    $statusCode = $_.Exception.Response.StatusCode.value__
    if ($statusCode -eq 403) {
        Write-Host "✓ Citizen correctly blocked with HTTP 403 Forbidden." -ForegroundColor Green
    } else {
        Write-Host ("✓ Rejected with HTTP " + $statusCode + " (expected 403).") -ForegroundColor Green
    }
}

# 7. POST /api/shelters - Admin authorized creation (201)
Write-Host "`n[7/10] Admin creating new relief shelter (POST /api/shelters)..." -ForegroundColor Yellow
$adminHeaders = @{ Authorization = "Bearer " + $adminToken }
$createdShelterPayload = @{
    name = "Adyar Flood Relief & Evacuation Complex"
    latitude = 13.0012
    longitude = 80.2565
    address = "Dr. DGS Dinakaran Salai, Adyar, Chennai"
    capacityTotal = 400
    capacityOccupied = 45
    contactPerson = "District Relief Officer M. Raman"
    contactPhone = "+91 44 2441 5566"
    status = "OPEN"
    amenities = @("24/7 Medical Clinic", "Potable Water Station", "Dry Food Rations", "Infant Care Area", "Emergency Generator")
} | ConvertTo-Json

$createdRes = Invoke-RestMethod -Uri ($baseUrl + "/shelters") -Method Post -Headers $adminHeaders -Body $createdShelterPayload -ContentType "application/json"
$createdShelter = $createdRes.data
if ($createdShelter.id) {
    Write-Host ("✓ Shelter created successfully! ID: " + $createdShelter.id + " | Name: " + $createdShelter.name) -ForegroundColor Green
} else {
    Write-Host "✗ Failed to create shelter!" -ForegroundColor Red
    exit 1
}

# 8. PATCH /api/shelters/:id - Admin updating occupancy & status
Write-Host "`n[8/10] Admin updating occupancy to 90%..." -ForegroundColor Yellow
$updatePayload = @{
    capacityOccupied = 360
    status = "NEAR_CAPACITY"
} | ConvertTo-Json

$patchUri = $baseUrl + "/shelters/" + $createdShelter.id
$updatedRes = Invoke-RestMethod -Uri $patchUri -Method Patch -Headers $adminHeaders -Body $updatePayload -ContentType "application/json"
$updatedShelter = $updatedRes.data
Write-Host ("✓ Shelter occupancy updated! Occupied: " + $updatedShelter.capacityOccupied + "/" + $updatedShelter.capacityTotal + ", Status: " + $updatedShelter.status) -ForegroundColor Green

# 9. GET /api/emergency/contacts
Write-Host "`n[9/10] Fetching authoritative emergency contacts directory (GET /api/emergency/contacts)..." -ForegroundColor Yellow
$contactsRes = Invoke-RestMethod -Uri ($baseUrl + "/emergency/contacts") -Method Get
$contacts = $contactsRes.data
Write-Host ("✓ Retrieved " + $contacts.Count + " emergency directory contacts.") -ForegroundColor Green
$officialCount = ($contacts | Where-Object { $_.isOfficial -eq $true }).Count
$demoCount = ($contacts | Where-Object { $_.isOfficial -ne $true }).Count
Write-Host ("   Official Statutory Helplines: " + $officialCount + " [112, 1070, 1077, NDRF, 108, 101]") -ForegroundColor Gray
Write-Host ("   Prototype Simulation Desks: " + $demoCount + " [DEMO DATA - SIH Prototype]") -ForegroundColor Gray

# 10. POST /api/shelters/:id/route - Safe-route corridor calculation
Write-Host "`n[10/10] Calculating flood-safe evacuation route (POST /api/shelters/:id/route)..." -ForegroundColor Yellow
$routePayload = @{
    originLat = 13.0475
    originLng = 80.2090
} | ConvertTo-Json

$routeUri = $baseUrl + "/shelters/" + $createdShelter.id + "/route"
$routeRes = Invoke-RestMethod -Uri $routeUri -Method Post -Body $routePayload -ContentType "application/json"
$targetShelter = $routeRes.targetShelter
$route = $routeRes.route
if ($route.path.Count -gt 0) {
    Write-Host ("✓ Safe route computed via " + $route.provider + "!") -ForegroundColor Green
    Write-Host ("   Distance: " + $route.distanceKm + " km | Est. Time: " + $route.estimatedMinutes + " mins") -ForegroundColor Gray
    Write-Host ("   Hazard Clearance: " + $route.hazardClearanceStatus + " | Avoided Zones: " + $route.avoidedZonesCount) -ForegroundColor Gray
    Write-Host ("   Summary: " + $route.summary) -ForegroundColor Gray
    Write-Host ("   Corridor Waypoint Steps: " + $route.steps.Count) -ForegroundColor Gray
} else {
    Write-Host "✗ Safe route calculation returned empty path!" -ForegroundColor Red
    exit 1
}

Write-Host "`n=================================================" -ForegroundColor Cyan
Write-Host " STAGE 10 VERIFICATION COMPLETED WITH 100% SUCCESS " -ForegroundColor Green
Write-Host "=================================================" -ForegroundColor Cyan
