# Test suite for HydroGuard Stage 2 Authentication & Authorization System
$BaseUrl = "http://localhost:5000"
$ErrorActionPreference = "Continue"

Write-Host "`n=======================================================" -ForegroundColor Cyan
Write-Host " HYDROGUARD STAGE 2 AUTHENTICATION SYSTEM VERIFICATION" -ForegroundColor Cyan
Write-Host "=======================================================`n" -ForegroundColor Cyan

function Assert-Equal($actual, $expected, $testName) {
    if ($actual -eq $expected) {
        Write-Host " PASS: $testName (Status: $actual)" -ForegroundColor Green
    } else {
        Write-Host " FAIL: $testName (Expected: $expected, Got: $actual)" -ForegroundColor Red
    }
}

# 1. Health check
Write-Host "--- 1. Testing System Health Endpoints ---" -ForegroundColor Yellow
$healthResp = Invoke-RestMethod -Uri "$BaseUrl/health" -Method Get
Assert-Equal $healthResp.status "healthy" "Root /health status check"

# 2. Register a new Citizen
Write-Host "`n--- 2. Testing User Registration ---" -ForegroundColor Yellow
$testEmail = "citizen_test_" + (Get-Random -Minimum 1000 -Maximum 9999) + "@example.com"
$regBody = @{
    email = $testEmail
    password = "SecurePassword123!"
    fullName = "Ravi Kumar"
    phone = "+91 98765 43210"
    role = "CITIZEN"
    latitude = 13.0827
    longitude = 80.2707
} | ConvertTo-Json

try {
    $regResp = Invoke-RestMethod -Uri "$BaseUrl/api/auth/register" -Method Post -Body $regBody -ContentType "application/json"
    Assert-Equal $regResp.success $true "Register new citizen"
    $citizenToken = $regResp.data.token
    $citizenId = $regResp.data.user.id
    if (-not $regResp.data.user.passwordHash) {
        Write-Host " PASS: Password hash successfully excluded from registration response" -ForegroundColor Green
    } else {
        Write-Host " FAIL: Password hash leaked in registration response!" -ForegroundColor Red
    }
} catch {
    Write-Host " FAIL: Register new citizen threw: $_" -ForegroundColor Red
}

# 3. Duplicate Registration (Should return 409 Conflict)
Write-Host "`n--- 3. Testing Duplicate Registration Prevention ---" -ForegroundColor Yellow
try {
    $dupResp = Invoke-WebRequest -Uri "$BaseUrl/api/auth/register" -Method Post -Body $regBody -ContentType "application/json"
    Write-Host " FAIL: Duplicate registration did not return 409 Conflict!" -ForegroundColor Red
} catch {
    $statusCode = $_.Exception.Response.StatusCode.value__
    Assert-Equal $statusCode 409 "Duplicate registration returns 409 Conflict"
}

# 4. Input Validation with Zod (Invalid Email and Short Password)
Write-Host "`n--- 4. Testing Zod Request Validation ---" -ForegroundColor Yellow
$invalidBody = @{
    email = "not-an-email"
    password = "123"
    fullName = ""
} | ConvertTo-Json

try {
    $invResp = Invoke-WebRequest -Uri "$BaseUrl/api/auth/register" -Method Post -Body $invalidBody -ContentType "application/json"
    Write-Host " FAIL: Invalid body did not return 400 Bad Request!" -ForegroundColor Red
} catch {
    $statusCode = $_.Exception.Response.StatusCode.value__
    Assert-Equal $statusCode 400 "Invalid payload returns 400 Bad Request"
}

# 5. User Login (Success)
Write-Host "`n--- 5. Testing User Login ---" -ForegroundColor Yellow
$loginBody = @{
    email = $testEmail
    password = "SecurePassword123!"
} | ConvertTo-Json

$loginResp = Invoke-RestMethod -Uri "$BaseUrl/api/auth/login" -Method Post -Body $loginBody -ContentType "application/json"
Assert-Equal $loginResp.success $true "Login with valid credentials"
$authToken = $loginResp.data.token
if (-not $loginResp.data.user.passwordHash) {
    Write-Host " PASS: Password hash excluded from login response" -ForegroundColor Green
} else {
    Write-Host " FAIL: Password hash leaked in login response!" -ForegroundColor Red
}

# 6. User Login (Invalid Password)
Write-Host "`n--- 6. Testing Invalid Password Handling ---" -ForegroundColor Yellow
$badLoginBody = @{
    email = $testEmail
    password = "WrongPassword!"
} | ConvertTo-Json

try {
    $badResp = Invoke-WebRequest -Uri "$BaseUrl/api/auth/login" -Method Post -Body $badLoginBody -ContentType "application/json"
    Write-Host " FAIL: Bad login did not return 401 Unauthorized!" -ForegroundColor Red
} catch {
    $statusCode = $_.Exception.Response.StatusCode.value__
    Assert-Equal $statusCode 401 "Bad password returns 401 Unauthorized"
}

# 7. Access Protected /api/auth/me without Token
Write-Host "`n--- 7. Testing Authentication Middleware Protection ---" -ForegroundColor Yellow
try {
    $noAuthResp = Invoke-WebRequest -Uri "$BaseUrl/api/auth/me" -Method Get
    Write-Host " FAIL: Unauthenticated access to /api/auth/me succeeded!" -ForegroundColor Red
} catch {
    $statusCode = $_.Exception.Response.StatusCode.value__
    Assert-Equal $statusCode 401 "Missing token returns 401 Unauthorized"
}

# 8. Access Protected /api/auth/me with Token
Write-Host "`n--- 8. Testing Protected Current User Endpoint (/api/auth/me) ---" -ForegroundColor Yellow
$authHeaders = @{ Authorization = "Bearer $authToken" }
$meResp = Invoke-RestMethod -Uri "$BaseUrl/api/auth/me" -Method Get -Headers $authHeaders
Assert-Equal $meResp.success $true "Authenticated /api/auth/me returns 200"
Assert-Equal $meResp.data.user.email $testEmail "Current user email matches authenticated user"

# 9. User Profile Endpoint (/api/users/me) & Update Profile
Write-Host "`n--- 9. Testing User Profile Endpoint (/api/users/me) & Update ---" -ForegroundColor Yellow
$profileResp = Invoke-RestMethod -Uri "$BaseUrl/api/users/me" -Method Get -Headers $authHeaders
Assert-Equal $profileResp.success $true "GET /api/users/me returns 200"

$patchBody = @{
    phone = "+91 99999 88888"
    department = "Community Flood Volunteers"
} | ConvertTo-Json
$patchResp = Invoke-RestMethod -Uri "$BaseUrl/api/users/me" -Method Patch -Headers $authHeaders -Body $patchBody -ContentType "application/json"
Assert-Equal $patchResp.success $true "PATCH /api/users/me updates profile"
Assert-Equal $patchResp.data.user.department "Community Flood Volunteers" "Updated department matches"

# 10. Role-Based Authorization: Citizen Forbidden from Admin Endpoint
Write-Host "`n--- 10. Testing Role Authorization: Citizen Access to Admin Endpoint ---" -ForegroundColor Yellow
try {
    $forbiddenResp = Invoke-WebRequest -Uri "$BaseUrl/api/admin/users" -Method Get -Headers $authHeaders
    Write-Host " FAIL: Citizen was able to access /api/admin/users!" -ForegroundColor Red
} catch {
    $statusCode = $_.Exception.Response.StatusCode.value__
    Assert-Equal $statusCode 403 "Citizen accessing admin route returns 403 Forbidden"
}

# 11. Admin Login and Access Admin Endpoints
Write-Host "`n--- 11. Testing Admin User Access ---" -ForegroundColor Yellow
$adminLoginBody = @{
    email = "admin@sih.gov.in"
    password = "admin123"
} | ConvertTo-Json

try {
    $adminLoginResp = Invoke-RestMethod -Uri "$BaseUrl/api/auth/login" -Method Post -Body $adminLoginBody -ContentType "application/json"
    $adminToken = $adminLoginResp.data.token
    $adminHeaders = @{ Authorization = "Bearer $adminToken" }
    
    $adminUsersResp = Invoke-RestMethod -Uri "$BaseUrl/api/admin/users" -Method Get -Headers $adminHeaders
    Assert-Equal $adminUsersResp.success $true "Admin accessing /api/admin/users returns 200"
    Write-Host " PASS: Admin retrieved $($adminUsersResp.data.total) registered users" -ForegroundColor Green

    # Promote the test citizen to AUTHORITY
    $roleChangeBody = @{ role = "AUTHORITY" } | ConvertTo-Json
    $roleResp = Invoke-RestMethod -Uri "$BaseUrl/api/admin/users/$citizenId/role" -Method Patch -Headers $adminHeaders -Body $roleChangeBody -ContentType "application/json"
    Assert-Equal $roleResp.success $true "Admin updated user role to AUTHORITY"
    Assert-Equal $roleResp.data.user.role "AUTHORITY" "User role changed to AUTHORITY"
} catch {
    Write-Host " FAIL: Admin login/actions threw: $_" -ForegroundColor Red
}

# 12. Logout & Token Invalidation
Write-Host "`n--- 12. Testing Logout & Token Blacklist Invalidation ---" -ForegroundColor Yellow
$logoutResp = Invoke-RestMethod -Uri "$BaseUrl/api/auth/logout" -Method Post -Headers $authHeaders
Assert-Equal $logoutResp.success $true "POST /api/auth/logout succeeds"

try {
    $revokedResp = Invoke-WebRequest -Uri "$BaseUrl/api/auth/me" -Method Get -Headers $authHeaders
    Write-Host " FAIL: Revoked token was still accepted!" -ForegroundColor Red
} catch {
    $statusCode = $_.Exception.Response.StatusCode.value__
    Assert-Equal $statusCode 401 "Request with blacklisted token returns 401 Unauthorized"
}

Write-Host "`n=======================================================" -ForegroundColor Cyan
Write-Host " ALL STAGE 2 AUTHENTICATION TESTS EXECUTED" -ForegroundColor Cyan
Write-Host "=======================================================`n" -ForegroundColor Cyan
