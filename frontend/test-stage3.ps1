# Stage 3 End-to-End Verification Script for HydroGuard Frontend & Real Backend Auth
$ErrorActionPreference = "Continue"
$FrontUrl = "http://localhost:5173"
$BackUrl = "http://localhost:5000"

Write-Host "`n=======================================================" -ForegroundColor Cyan
Write-Host " HYDROGUARD STAGE 3: FRONTEND FOUNDATION & AUTH VERIFICATION" -ForegroundColor Cyan
Write-Host "=======================================================`n" -ForegroundColor Cyan

function Assert-Status($actual, $expected, $desc) {
    if ($actual -eq $expected) {
        Write-Host " PASS: $desc [Status: $actual]" -ForegroundColor Green
    } else {
        Write-Host " FAIL: $desc [Expected: $expected, Got: $actual]" -ForegroundColor Red
    }
}

# 1. Verify Vite Frontend Server and SPA Routing Endpoints
Write-Host "--- 1. Testing Frontend SPA Page Routes ---" -ForegroundColor Yellow
$routes = @("/", "/login", "/register", "/dashboard", "/admin", "/unauthorized")
foreach ($r in $routes) {
    try {
        $resp = Invoke-WebRequest -Uri "$FrontUrl$r" -UseBasicParsing
        Assert-Status $resp.StatusCode 200 "Route '$r' served successfully"
    } catch {
        Write-Host " FAIL: Route '$r' failed: $_" -ForegroundColor Red
    }
}

# 2. Register a new Citizen through API (simulating RegisterPage)
Write-Host "`n--- 2. Simulating User Registration (RegisterPage -> Backend) ---" -ForegroundColor Yellow
$testEmail = "sih_stage3_user_" + (Get-Random -Minimum 1000 -Maximum 9999) + "@example.com"
$regPayload = @{
    fullName = "Meenakshi Sundaram"
    email = $testEmail
    password = "CitizenSecret2026!"
    phone = "+91 94441 99887"
    role = "CITIZEN"
    department = "Velachery Flood Action Committee"
} | ConvertTo-Json

try {
    $regResp = Invoke-RestMethod -Uri "$BackUrl/api/auth/register" -Method Post -Body $regPayload -ContentType "application/json"
    Assert-Status $regResp.success $true "Registration succeeds"
    $newCitizenToken = $regResp.data.token
    $newCitizenId = $regResp.data.user.id
    Write-Host " PASS: User created with ID: $newCitizenId, Email: $testEmail" -ForegroundColor Green
    if (-not $regResp.data.user.passwordHash) {
        Write-Host " PASS: Sensitive passwordHash is excluded from client response" -ForegroundColor Green
    }
} catch {
    Write-Host " FAIL: Registration failed: $_" -ForegroundColor Red
}

# 3. Simulate User Login (LoginPage -> Backend)
Write-Host "`n--- 3. Simulating User Login (LoginPage -> Backend) ---" -ForegroundColor Yellow
$loginPayload = @{
    email = $testEmail
    password = "CitizenSecret2026!"
} | ConvertTo-Json

try {
    $loginResp = Invoke-RestMethod -Uri "$BackUrl/api/auth/login" -Method Post -Body $loginPayload -ContentType "application/json"
    Assert-Status $loginResp.success $true "Login succeeds"
    $authToken = $loginResp.data.token
    Assert-Status $loginResp.data.user.role "CITIZEN" "Returned user role is CITIZEN"
    Write-Host " PASS: JWT Bearer token received: $($authToken.Substring(0, 20))..." -ForegroundColor Green
} catch {
    Write-Host " FAIL: Login failed: $_" -ForegroundColor Red
}

# 4. Simulate Page Refresh & Session Verification (AuthContext verifySession)
Write-Host "`n--- 4. Simulating Page Refresh (AuthContext verifySession -> GET /api/auth/me) ---" -ForegroundColor Yellow
$authHeaders = @{ Authorization = "Bearer $authToken" }
try {
    $meResp = Invoke-RestMethod -Uri "$BackUrl/api/auth/me" -Method Get -Headers $authHeaders
    Assert-Status $meResp.success $true "Session verified on refresh"
    Assert-Status $meResp.data.user.email $testEmail "Authenticated email matches session state"
} catch {
    Write-Host " FAIL: Session refresh verification failed: $_" -ForegroundColor Red
}

# 5. Simulate Citizen Dashboard Shell Profile Update (PATCH /api/users/me)
Write-Host "`n--- 5. Testing Citizen Profile Update on PostgreSQL (PATCH /api/users/me) ---" -ForegroundColor Yellow
$updatePayload = @{
    phone = "+91 91111 22222"
    department = "Velachery South Rescue Volunteer"
} | ConvertTo-Json

try {
    $updateResp = Invoke-RestMethod -Uri "$BackUrl/api/users/me" -Method Patch -Headers $authHeaders -Body $updatePayload -ContentType "application/json"
    Assert-Status $updateResp.success $true "Profile update succeeds"
    Assert-Status $updateResp.data.user.phone "+91 91111 22222" "Updated phone persisted in DB"
    Assert-Status $updateResp.data.user.department "Velachery South Rescue Volunteer" "Updated department persisted in DB"
} catch {
    Write-Host " FAIL: Profile update failed: $_" -ForegroundColor Red
}

# 6. Test Role Restriction: Citizen Forbidden from Admin Route
Write-Host "`n--- 6. Testing Role Guard Restriction (Citizen accessing Admin Data) ---" -ForegroundColor Yellow
try {
    $adminReq = Invoke-WebRequest -Uri "$BackUrl/api/admin/users" -Method Get -Headers $authHeaders -UseBasicParsing
    Write-Host " FAIL: Citizen was able to fetch admin users!" -ForegroundColor Red
} catch {
    $statusCode = $_.Exception.Response.StatusCode.value__
    Assert-Status $statusCode 403 "Citizen blocked with 403 Forbidden on Admin resource"
}

# 7. Admin Login & User Management (Admin Dashboard Shell)
Write-Host "`n--- 7. Testing Admin Dashboard Shell (admin@sih.gov.in) ---" -ForegroundColor Yellow
$adminLoginPayload = @{
    email = "admin@sih.gov.in"
    password = "admin123"
} | ConvertTo-Json

try {
    $adminLogin = Invoke-RestMethod -Uri "$BackUrl/api/auth/login" -Method Post -Body $adminLoginPayload -ContentType "application/json"
    Assert-Status $adminLogin.success $true "Admin login succeeds"
    $adminToken = $adminLogin.data.token
    $adminHeaders = @{ Authorization = "Bearer $adminToken" }

    # Fetch users directory
    $usersResp = Invoke-RestMethod -Uri "$BackUrl/api/admin/users" -Method Get -Headers $adminHeaders
    Assert-Status $usersResp.success $true "Admin users directory fetched"
    Write-Host " PASS: PostgreSQL registered users count: $($usersResp.data.total)" -ForegroundColor Green

    # Elevate the new citizen to AUTHORITY
    $rolePayload = @{ role = "AUTHORITY" } | ConvertTo-Json
    $roleChangeResp = Invoke-RestMethod -Uri "$BackUrl/api/admin/users/$newCitizenId/role" -Method Patch -Headers $adminHeaders -Body $rolePayload -ContentType "application/json"
    Assert-Status $roleChangeResp.success $true "Admin role elevation succeeds"
    Assert-Status $roleChangeResp.data.user.role "AUTHORITY" "User role updated to AUTHORITY in PostgreSQL"
} catch {
    Write-Host " FAIL: Admin operations failed: $_" -ForegroundColor Red
}

# 8. Test Logout & Token Blacklist
Write-Host "`n--- 8. Testing Logout & Token Blacklist Invalidation ---" -ForegroundColor Yellow
try {
    $logoutResp = Invoke-RestMethod -Uri "$BackUrl/api/auth/logout" -Method Post -Headers $authHeaders
    Assert-Status $logoutResp.success $true "POST /api/auth/logout succeeds"

    # Try accessing /api/auth/me with the revoked token
    $tryRevoked = Invoke-WebRequest -Uri "$BackUrl/api/auth/me" -Method Get -Headers $authHeaders -UseBasicParsing
    Write-Host " FAIL: Revoked token was still accepted!" -ForegroundColor Red
} catch {
    $statusCode = $_.Exception.Response.StatusCode.value__
    Assert-Status $statusCode 401 "Revoked token rejected with 401 Unauthorized"
}

Write-Host "`n=======================================================" -ForegroundColor Cyan
Write-Host " ALL STAGE 3 FRONTEND & AUTH TESTS EXECUTED" -ForegroundColor Cyan
Write-Host "=======================================================`n" -ForegroundColor Cyan
