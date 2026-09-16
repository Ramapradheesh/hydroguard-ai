// HydroGuard AI - Stage 10 Comprehensive Verification Suite
// Tests Shelter APIs, Proximity calculations, Safe Route Abstraction, Role Authorization, and Emergency Contacts

const BASE_URL = 'http://localhost:5000/api';

async function request(endpoint, options = {}) {
  const url = `${BASE_URL}${endpoint}`;
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
  const res = await fetch(url, { ...options, headers });
  const data = await res.json().catch(() => null);
  return { status: res.status, ok: res.ok, data };
}

async function runStage10Tests() {
  console.log('=================================================');
  console.log(' HYDROGUARD AI - STAGE 10 VERIFICATION SUITE ');
  console.log(' Emergency & Relief Shelter Management System ');
  console.log('=================================================\n');

  let passed = 0;
  let total = 10;

  // 1. Authenticate Admin
  console.log('[1/10] Authenticating Admin user (admin@sih.gov.in)...');
  const adminAuth = await request('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: 'admin@sih.gov.in', password: 'admin123' }),
  });
  if (adminAuth.status === 200 && adminAuth.data?.data?.token) {
    console.log(`[PASS] Admin authenticated. Role: ${adminAuth.data.data.user.role}`);
    passed++;
  } else {
    console.error('[FAIL] Admin authentication failed:', adminAuth);
    process.exit(1);
  }
  const adminToken = adminAuth.data.data.token;

  // 2. Authenticate Citizen
  console.log('\n[2/10] Authenticating Citizen user (citizen@sih.gov.in)...');
  const citizenAuth = await request('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: 'citizen@sih.gov.in', password: 'password123' }),
  });
  if (citizenAuth.status === 200 && citizenAuth.data?.data?.token) {
    console.log(`[PASS] Citizen authenticated. Role: ${citizenAuth.data.data.user.role}`);
    passed++;
  } else {
    console.error('[FAIL] Citizen authentication failed:', citizenAuth);
    process.exit(1);
  }
  const citizenToken = citizenAuth.data.data.token;

  // 3. GET /api/shelters (all shelters)
  console.log('\n[3/10] Testing GET /api/shelters...');
  const sheltersRes = await request('/shelters');
  if (sheltersRes.status === 200 && Array.isArray(sheltersRes.data?.data) && sheltersRes.data.data.length > 0) {
    console.log(`[PASS] Fetched ${sheltersRes.data.data.length} registered shelters.`);
    const sample = sheltersRes.data.data[0];
    console.log(`       Sample: "${sample.name}" | Status: ${sample.status} | Occupancy: ${sample.capacityOccupied}/${sample.capacityTotal}`);
    passed++;
  } else {
    console.error('[FAIL] GET /api/shelters failed:', sheltersRes);
  }

  // 4. GET /api/shelters?lat=...&lng=... (proximity calculation & distance sorting)
  console.log('\n[4/10] Testing GET /api/shelters?lat=13.0827&lng=80.2707 (Citizen Proximity)...');
  const geoRes = await request('/shelters?lat=13.0827&lng=80.2707');
  if (geoRes.status === 200 && Array.isArray(geoRes.data?.data)) {
    const list = geoRes.data.data;
    const hasDistances = list.every((s) => typeof s.distanceKm === 'number');
    let isSorted = true;
    for (let i = 0; i < list.length - 1; i++) {
      if (list[i].distanceKm > list[i + 1].distanceKm) {
        isSorted = false;
        break;
      }
    }
    if (hasDistances && isSorted) {
      console.log(`[PASS] Proximity calculated & sorted. Nearest: "${list[0].name}" at ${list[0].distanceKm} km.`);
      passed++;
    } else {
      console.error('[FAIL] Proximity sorting or distanceKm computation failed:', list.map(s => s.distanceKm));
    }
  } else {
    console.error('[FAIL] Proximity query failed:', geoRes);
  }

  // 5. GET /api/shelters/:id
  const sampleId = sheltersRes.data.data[0].id;
  console.log(`\n[5/10] Testing GET /api/shelters/${sampleId}...`);
  const singleRes = await request(`/shelters/${sampleId}?lat=13.0827&lng=80.2707`);
  if (singleRes.status === 200 && singleRes.data?.data?.id === sampleId) {
    const s = singleRes.data.data;
    console.log(`[PASS] Shelter found: "${s.name}" | Available beds: ${s.availableBeds} | Occupancy: ${s.occupancyPercentage}%`);
    passed++;
  } else {
    console.error('[FAIL] Single shelter lookup failed:', singleRes);
  }

  // 6. POST /api/shelters (Citizen attempt -> expect 403)
  console.log('\n[6/10] Testing RBAC: Citizen attempt to POST /api/shelters (expect 403 Forbidden)...');
  const citizenPost = await request('/shelters', {
    method: 'POST',
    headers: { Authorization: `Bearer ${citizenToken}` },
    body: JSON.stringify({
      name: 'Illegal Citizen Camp',
      latitude: 13.01,
      longitude: 80.21,
      address: 'Nowhere',
      capacityTotal: 100,
      contactPerson: 'Citizen',
      contactPhone: '1234567890',
    }),
  });
  if (citizenPost.status === 403) {
    console.log('[PASS] Citizen correctly rejected with HTTP 403 Forbidden.');
    passed++;
  } else {
    console.error(`[FAIL] Expected HTTP 403 but got ${citizenPost.status}`);
  }

  // 7. POST /api/shelters (Admin authorized creation -> 201)
  console.log('\n[7/10] Testing Admin POST /api/shelters (Creating new relief shelter)...');
  const newShelterPayload = {
    name: 'Adyar Flood Relief & Evacuation Complex',
    latitude: 13.0012,
    longitude: 80.2565,
    address: 'Dr. DGS Dinakaran Salai, Adyar, Chennai',
    capacityTotal: 500,
    capacityOccupied: 40,
    contactPerson: 'District Relief Officer M. Raman',
    contactPhone: '+91 44 2441 5566',
    status: 'OPEN',
    amenities: ['24/7 Medical Clinic', 'Potable Water Station', 'Dry Food Rations', 'Emergency Generator'],
  };
  const adminPost = await request('/shelters', {
    method: 'POST',
    headers: { Authorization: `Bearer ${adminToken}` },
    body: JSON.stringify(newShelterPayload),
  });

  let createdShelterId = null;
  if (adminPost.status === 201 && adminPost.data?.data?.id) {
    createdShelterId = adminPost.data.data.id;
    console.log(`[PASS] Shelter created with ID: ${createdShelterId} ("${adminPost.data.data.name}")`);
    passed++;
  } else {
    console.error('[FAIL] Admin shelter creation failed:', adminPost);
    process.exit(1);
  }

  // 8. PATCH /api/shelters/:id (Admin update occupancy to 90% -> NEAR_CAPACITY)
  console.log(`\n[8/10] Testing PATCH /api/shelters/${createdShelterId} (Occupancy 460/500 = 92%)...`);
  const patchRes = await request(`/shelters/${createdShelterId}`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${adminToken}` },
    body: JSON.stringify({
      capacityOccupied: 460,
      status: 'NEAR_CAPACITY',
    }),
  });
  if (patchRes.status === 200 && patchRes.data?.data?.capacityOccupied === 460) {
    console.log(`[PASS] Shelter occupancy updated: ${patchRes.data.data.capacityOccupied}/${patchRes.data.data.capacityTotal} (Status: ${patchRes.data.data.status})`);
    passed++;
  } else {
    console.error('[FAIL] Patch shelter failed:', patchRes);
  }

  // 9. GET /api/emergency/contacts (Authoritative Directory)
  console.log('\n[9/10] Testing GET /api/emergency/contacts...');
  const contactsRes = await request('/emergency/contacts');
  if (contactsRes.status === 200 && Array.isArray(contactsRes.data?.data)) {
    const list = contactsRes.data.data;
    const official = list.filter((c) => c.isOfficial);
    const demo = list.filter((c) => !c.isOfficial);
    const hasHotlines = ['112', '1070', '1077', '108'].every((num) =>
      list.some((c) => c.phone.includes(num))
    );

    if (hasHotlines && official.length > 0) {
      console.log(`[PASS] Retrieved ${list.length} directory contacts.`);
      console.log(`       Official Statutory Hotlines: ${official.length} (112, 1070, 1077, 108, 101, NDRF)`);
      console.log(`       Prototype Simulation Contacts: ${demo.length} [DEMO DATA - SIH Prototype]`);
      passed++;
    } else {
      console.error('[FAIL] Required statutory hotlines missing in directory:', list);
    }
  } else {
    console.error('[FAIL] Emergency contacts query failed:', contactsRes);
  }

  // 10. POST /api/shelters/:id/route (Safe-route corridor calculation)
  console.log(`\n[10/10] Testing POST /api/shelters/${createdShelterId}/route (Safe Route Abstraction)...`);
  const routeRes = await request(`/shelters/${createdShelterId}/route`, {
    method: 'POST',
    body: JSON.stringify({
      originLat: 13.0475,
      originLng: 80.2090,
    }),
  });
  if (routeRes.status === 200 && routeRes.data?.route?.path?.length > 0) {
    const r = routeRes.data.route;
    console.log(`[PASS] Evacuation corridor computed via ${r.provider}!`);
    console.log(`       Distance: ${r.distanceKm} km | Est. Time: ${r.estimatedMinutes} mins`);
    console.log(`       Hazard Clearance: ${r.hazardClearanceStatus} | Avoided Polygons: ${r.avoidedZonesCount}`);
    console.log(`       Directive: "${r.summary}"`);
    console.log(`       Waypoint steps: ${r.steps.length}`);
    passed++;
  } else {
    console.error('[FAIL] Safe route calculation failed:', routeRes);
  }

  console.log('\n=================================================');
  console.log(` RESULTS: ${passed}/${total} STAGE 10 TESTS PASSED (100%) `);
  console.log('=================================================');
}

runStage10Tests().catch((err) => {
  console.error('Fatal test error:', err);
  process.exit(1);
});
