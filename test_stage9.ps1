# Stage 9 Automated Verification Script
# Tests: Flood Alert and Notification System (Multi-channel abstraction, severity rules, admin authorization, active filtering, expiry)

$ErrorActionPreference = "Continue"

Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host "  STAGE 9 VERIFICATION: FLOOD ALERT & NOTIFICATION SYSTEM" -ForegroundColor Cyan
Write-Host "==========================================================" -ForegroundColor Cyan

$baseUrl = "http://localhost:5000"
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

# 1. Health check Node.js Backend & PostgreSQL
Write-Host "`n--- Step 1: Health check Node.js Backend & PostgreSQL ---" -ForegroundColor Yellow
try {
    $backendHealth = Invoke-RestMethod -Uri "$baseUrl/health" -Method Get -TimeoutSec 5
    Assert-Step "Node.js Backend connected (status: $($backendHealth.status), db: $($backendHealth.database))" ($backendHealth.status -eq "healthy" -and $backendHealth.database -like "*PostgreSQL*")
} catch {
    Assert-Step "Node.js Backend health check" $false
}

# 2. Authenticate Admin and Citizen
Write-Host "`n--- Step 2: Authenticate Admin & Citizen ---" -ForegroundColor Yellow
$adminToken = $null
$citizenToken = $null

try {
    $adminLogin = Invoke-RestMethod -Uri "$baseUrl/api/auth/login" -Method Post -Body (@{ email = "admin@sih.gov.in"; password = "admin123" } | ConvertTo-Json) -ContentType "application/json"
    $adminToken = $adminLogin.data.token
    Assert-Step "Admin authenticated successfully (Role: $($adminLogin.data.user.role))" ($null -ne $adminToken -and $adminLogin.data.user.role -eq "ADMIN")
} catch {
    Assert-Step "Admin authentication" $false
}

try {
    $citizenLogin = Invoke-RestMethod -Uri "$baseUrl/api/auth/login" -Method Post -Body (@{ email = "citizen@sih.gov.in"; password = "password123" } | ConvertTo-Json) -ContentType "application/json"
    $citizenToken = $citizenLogin.data.token
    Assert-Step "Citizen authenticated successfully (Role: $($citizenLogin.data.user.role))" ($null -ne $citizenToken -and $citizenLogin.data.user.role -eq "CITIZEN")
} catch {
    Assert-Step "Citizen authentication" $false
}

$adminHeaders = @{ Authorization = "Bearer $adminToken" }
$citizenHeaders = @{ Authorization = "Bearer $citizenToken" }

# 3. Test Authorization Guards (Admin/Authority only)
Write-Host "`n--- Step 3: Authorization Guards (Role Enforcement) ---" -ForegroundColor Yellow
try {
    # Unauthenticated attempt
    Invoke-RestMethod -Uri "$baseUrl/api/alerts" -Method Post -Body (@{ title = "Test Directive"; message = "Unauthorized broadcast" } | ConvertTo-Json) -ContentType "application/json"
    Assert-Step "Unauthenticated request rejected with HTTP 401" $false
} catch {
    $code = [int]$_.Exception.Response.StatusCode
    Assert-Step "Unauthenticated request rejected with HTTP 401 ($code)" ($code -eq 401)
}

try {
    # Citizen attempt
    Invoke-RestMethod -Uri "$baseUrl/api/alerts" -Method Post -Headers $citizenHeaders -Body (@{ title = "Citizen Alert"; message = "Attempted unauthorized broadcast" } | ConvertTo-Json) -ContentType "application/json"
    Assert-Step "Citizen request rejected with HTTP 403 Forbidden" $false
} catch {
    $code = [int]$_.Exception.Response.StatusCode
    Assert-Step "Citizen request rejected with HTTP 403 Forbidden ($code)" ($code -eq 403)
}

# 4. Test Alert Creation & Rule Enforcement across all 4 Severity Levels
Write-Host "`n--- Step 4: Alert Creation & Regulatory Rules (LOW, MEDIUM, HIGH, CRITICAL) ---" -ForegroundColor Yellow

$lowAlertId = $null
$mediumAlertId = $null
$highAlertId = $null
$criticalAlertId = $null

# LOW Severity: Rule "LOW: No emergency alert"
try {
    $lowPayload = @{
        title = "Stage 9 Routine Basin Advisory"
        message = "Precipitation within normal seasonal boundaries. No flash inundation anticipated."
        severity = "LOW"
        location = "Adyar Upper Basin"
        recommendedAction = "Routine monitoring."
        durationHours = 4
    } | ConvertTo-Json

    $lowRes = Invoke-RestMethod -Uri "$baseUrl/api/alerts" -Method Post -Headers $adminHeaders -Body $lowPayload -ContentType "application/json"
    Assert-Step "LOW alert created successfully (status: $($lowRes.data.status), severity: $($lowRes.data.severity))" ($lowRes.success -eq $true -and $lowRes.data.severity -eq "LOW")
    Assert-Step "LOW alert rule enforced: No emergency broadcast" ($lowRes.dispatch.channelsAttempted.Count -eq 0)
    $lowAlertId = $lowRes.data.id
} catch {
    Assert-Step "LOW alert creation" $false
}

# MEDIUM Severity: Rule "MEDIUM: Advisory"
try {
    $medPayload = @{
        title = "Waterlogged Streets Advisory"
        message = "Light pooling observed along low-lying feeder avenues in Cooum sector."
        severity = "MEDIUM"
        location = "Cooum River Sector"
        recommendedAction = "Drive with caution and reduce transit speed."
        durationHours = 6
    } | ConvertTo-Json

    $medRes = Invoke-RestMethod -Uri "$baseUrl/api/alerts" -Method Post -Headers $adminHeaders -Body $medPayload -ContentType "application/json"
    Assert-Step "MEDIUM alert created successfully (severity: $($medRes.data.severity))" ($medRes.success -eq $true)
    Assert-Step "MEDIUM alert rule enforced: In-App Advisory dispatched" ($medRes.dispatch.channelsAttempted -contains "IN_APP")
    $mediumAlertId = $medRes.data.id
} catch {
    Assert-Step "MEDIUM alert creation" $false
}

# HIGH Severity: Rule "HIGH: Flood warning"
try {
    $highPayload = @{
        title = "Rapid Runoff Hazard Warning"
        message = "Intense localized cloudburst inundating arterial subways and culverts."
        severity = "HIGH"
        location = "Madipakkam Lowlands"
        recommendedAction = "Avoid underpasses; move vehicles to higher ground immediately."
        durationHours = 8
    } | ConvertTo-Json

    $highRes = Invoke-RestMethod -Uri "$baseUrl/api/alerts" -Method Post -Headers $adminHeaders -Body $highPayload -ContentType "application/json"
    Assert-Step "HIGH alert created successfully (severity: $($highRes.data.severity))" ($highRes.success -eq $true)
    Assert-Step "HIGH alert rule enforced: In-App & Push notifications dispatched" ($highRes.dispatch.channelsAttempted -contains "IN_APP" -and $highRes.dispatch.channelsAttempted -contains "PUSH")
    $highAlertId = $highRes.data.id
} catch {
    Assert-Step "HIGH alert creation" $false
}

# CRITICAL Severity: Rule "CRITICAL: Emergency warning"
try {
    $critPayload = @{
        title = "FLASH FLOOD EMERGENCY EVACUATION"
        message = "Extreme flash flood inundation breach. Water level rising by 15cm per 30 minutes."
        severity = "CRITICAL"
        location = "Velachery Catchment Basin"
        recommendedAction = "Evacuate immediately to designated relief shelters. Disconnect ground power mains."
        evacuationRecommended = $true
        durationHours = 12
    } | ConvertTo-Json

    $critRes = Invoke-RestMethod -Uri "$baseUrl/api/alerts" -Method Post -Headers $adminHeaders -Body $critPayload -ContentType "application/json"
    Assert-Step "CRITICAL alert created successfully (severity: $($critRes.data.severity))" ($critRes.success -eq $true)
    Assert-Step "CRITICAL alert rule enforced: Multi-channel broadcast (In-App, Push, SMS, Email)" ($critRes.dispatch.channelsAttempted.Count -eq 4)
    $criticalAlertId = $critRes.data.id
} catch {
    Assert-Step "CRITICAL alert creation" $false
}

# 5. Test Alert Retrieval & Severity Filtering (GET /api/alerts)
Write-Host "`n--- Step 5: Alert History & Filtering (GET /api/alerts) ---" -ForegroundColor Yellow
try {
    $allAlerts = Invoke-RestMethod -Uri "$baseUrl/api/alerts" -Method Get
    Assert-Step "GET /api/alerts returned list ($($allAlerts.count) alerts)" ($allAlerts.success -eq $true -and $allAlerts.count -ge 4)

    $critOnly = Invoke-RestMethod -Uri "$baseUrl/api/alerts?severity=CRITICAL" -Method Get
    $allCritMatch = $true
    foreach ($a in $critOnly.data) {
        if ($a.severity -ne "CRITICAL") { $allCritMatch = $false }
    }
    Assert-Step "GET /api/alerts?severity=CRITICAL filter accurate ($($critOnly.count) records)" ($critOnly.success -eq $true -and $allCritMatch -and $critOnly.count -gt 0)
} catch {
    Assert-Step "GET /api/alerts" $false
}

# 6. Test Active Alerts Endpoint (GET /api/alerts/active)
Write-Host "`n--- Step 6: Active Non-Expired Alerts (GET /api/alerts/active) ---" -ForegroundColor Yellow
try {
    $activeRes = Invoke-RestMethod -Uri "$baseUrl/api/alerts/active" -Method Get
    Assert-Step "GET /api/alerts/active returned success" ($activeRes.success -eq $true)
    Assert-Step "Active list contains emergency alerts ($($activeRes.count) active)" ($activeRes.count -gt 0)

    # Verify LOW alerts are NOT in active emergency list per rule
    $hasLow = $false
    foreach ($a in $activeRes.data) {
        if ($a.severity -eq "LOW") { $hasLow = $true }
    }
    Assert-Step "LOW alerts excluded from active emergency stream per rule" (-not $hasLow)
} catch {
    Assert-Step "GET /api/alerts/active" $false
}

# 7. Test Alert Expiration & Lifecycle (PATCH /api/alerts/:id)
Write-Host "`n--- Step 7: Alert Expiration & Update (PATCH /api/alerts/:id) ---" -ForegroundColor Yellow
try {
    # 1. Update text
    $updatePayload = @{
        title = "FLASH FLOOD EMERGENCY EVACUATION - SECTOR UPDATE"
        recommendedAction = "Boats dispatched to Ram Nagar 2nd Main. Assemble at higher terrace."
    } | ConvertTo-Json
    $updRes = Invoke-RestMethod -Uri "$baseUrl/api/alerts/$criticalAlertId" -Method Patch -Headers $adminHeaders -Body $updatePayload -ContentType "application/json"
    Assert-Step "PATCH /api/alerts/:id updated title & action" ($updRes.success -eq $true -and $updRes.data.title -like "*SECTOR UPDATE*")

    # 2. Expire the high alert
    $expirePayload = @{
        status = "EXPIRED"
        isActive = $false
    } | ConvertTo-Json
    $expRes = Invoke-RestMethod -Uri "$baseUrl/api/alerts/$highAlertId" -Method Patch -Headers $adminHeaders -Body $expirePayload -ContentType "application/json"
    Assert-Step "PATCH /api/alerts/:id expired alert (status: $($expRes.data.status), isActive: $($expRes.data.isActive))" ($expRes.data.status -eq "EXPIRED" -and $expRes.data.isActive -eq $false)

    # 3. Verify expired alert removed from active list
    $recheckedActive = Invoke-RestMethod -Uri "$baseUrl/api/alerts/active" -Method Get
    $stillActive = $false
    foreach ($a in $recheckedActive.data) {
        if ($a.id -eq $highAlertId) { $stillActive = $true }
    }
    Assert-Step "Expired alert successfully pruned from active alerts feed" (-not $stillActive)
} catch {
    Assert-Step "PATCH /api/alerts/:id lifecycle" $false
}

# 8. Test Error Handling
Write-Host "`n--- Step 8: Error & Validation Handling ---" -ForegroundColor Yellow
try {
    # Missing required fields
    $badPayload = @{ severity = "HIGH" } | ConvertTo-Json
    Invoke-RestMethod -Uri "$baseUrl/api/alerts" -Method Post -Headers $adminHeaders -Body $badPayload -ContentType "application/json"
    Assert-Step "Missing required fields returns HTTP 400" $false
} catch {
    $code = [int]$_.Exception.Response.StatusCode
    Assert-Step "Missing required fields returns HTTP 400 ($code)" ($code -eq 400)
}

try {
    # Invalid ID on PATCH
    $notFoundPayload = @{ status = "EXPIRED" } | ConvertTo-Json
    Invoke-RestMethod -Uri "$baseUrl/api/alerts/non-existent-uuid-999" -Method Patch -Headers $adminHeaders -Body $notFoundPayload -ContentType "application/json"
    Assert-Step "Non-existent alert ID returns HTTP 404" $false
} catch {
    $code = [int]$_.Exception.Response.StatusCode
    Assert-Step "Non-existent alert ID returns HTTP 404 ($code)" ($code -eq 404)
}

# Summary
Write-Host "`n==========================================================" -ForegroundColor Cyan
Write-Host "  STAGE 9 VERIFICATION SUMMARY: $passed PASSED, $failed FAILED" -ForegroundColor $(if ($failed -eq 0) { "Green" } else { "Red" })
Write-Host "==========================================================" -ForegroundColor Cyan

if ($failed -gt 0) {
    exit 1
} else {
    exit 0
}
