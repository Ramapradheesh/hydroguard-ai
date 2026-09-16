// HydroGuard AI - Stage 12 Comprehensive Verification Suite
// Verifies Socket.IO Real-Time WebSockets Architecture:
// 1. Multi-Client Concurrency (Admin & Citizen)
// 2. Heartbeat (Ping/Pong) and Zone Subscriptions
// 3. New Flood Report Submission (report:new)
// 4. Report Verification & Status Change (report:status_change & report:verified)
// 5. New Emergency Alert Broadcast (alert:broadcast & alert:new)
// 6. Alert Deactivation / Expiry (alert:deactivated & alert:expired)
// 7. Risk-Zone / Cloudburst Simulation Update (risk:updated & zone:updated)
// 8. AI Flood Prediction Update (prediction:new & prediction:updated)
// 9. Shelter Capacity Update & Authority Actions (shelter:updated & authority:action)
// 10. Reconnect Behavior

const { io } = require('./frontend/node_modules/socket.io-client');

const SOCKET_URL = 'http://localhost:5000';
const API_URL = 'http://localhost:5000/api';

async function apiRequest(endpoint, options = {}) {
  const url = `${API_URL}${endpoint}`;
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
  const res = await fetch(url, { ...options, headers });
  const data = await res.json().catch(() => null);
  return { status: res.status, ok: res.ok, data };
}

function waitForEvent(socket, eventName, timeoutMs = 8000) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`Timeout waiting for event "${eventName}" on socket ${socket.id} (${timeoutMs}ms)`));
    }, timeoutMs);

    socket.once(eventName, (data) => {
      clearTimeout(timer);
      resolve(data);
    });
  });
}

async function runStage12Tests() {
  console.log('======================================================');
  console.log(' HYDROGUARD AI - STAGE 12 VERIFICATION SUITE ');
  console.log(' Real-Time Updates (Socket.IO & WebSockets Architecture) ');
  console.log('======================================================\n');

  let passed = 0;
  const total = 10;

  // Authenticate Admin and Citizen
  console.log('Authenticating Admin and Citizen REST sessions...');
  const adminAuth = await apiRequest('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: 'admin@sih.gov.in', password: 'admin123' }),
  });
  if (!adminAuth.ok) {
    console.error('[FAIL] Admin login failed:', adminAuth);
    process.exit(1);
  }
  const adminToken = adminAuth.data.data.token;

  const citizenAuth = await apiRequest('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: 'citizen@sih.gov.in', password: 'password123' }),
  });
  if (!citizenAuth.ok) {
    console.error('[FAIL] Citizen login failed:', citizenAuth);
    process.exit(1);
  }
  const citizenToken = citizenAuth.data.data.token;

  // Retrieve available risk zones
  const zonesRes = await apiRequest('/risk-zones');
  const targetZone = zonesRes.data?.data?.[0];
  const targetZoneId = targetZone ? targetZone.id : 'zone-velachery-lowlands';
  console.log(`[OK] REST Sessions initialized. Target Risk Zone: ${targetZoneId}\n`);

  // 1. Multi-Client Concurrency
  console.log('[1/10] Testing Multi-Client Concurrency: Connecting Client A (Admin) & Client B (Citizen)...');
  const clientA = io(SOCKET_URL, { transports: ['websocket', 'polling'], forceNew: true });
  const clientB = io(SOCKET_URL, { transports: ['websocket', 'polling'], forceNew: true });

  const [ackA, ackB] = await Promise.all([
    waitForEvent(clientA, 'connection:ack'),
    waitForEvent(clientB, 'connection:ack'),
  ]);

  if (ackA && ackB && clientA.id && clientB.id) {
    console.log(`[PASS] Both clients connected concurrently. Client A: ${clientA.id}, Client B: ${clientB.id}. Active: ${ackB.activeClients}`);
    passed++;
  } else {
    console.error('[FAIL] Multi-client connection failed:', { ackA, ackB });
  }

  // 2. Heartbeat (Ping / Pong) and Zone Subscription
  console.log('\n[2/10] Testing Heartbeat (Ping/Pong) & Room Subscription...');
  const pongPromise = waitForEvent(clientA, 'pong');
  clientA.emit('ping');
  const pongRes = await pongPromise;

  const zonePromise = waitForEvent(clientB, 'zone:joined');
  clientB.emit('join:zone', targetZoneId);
  const zoneRes = await zonePromise;

  if (pongRes && zoneRes && zoneRes.zoneId === targetZoneId) {
    console.log(`[PASS] Ping/Pong pong received at ${pongRes.timestamp}. Client B joined zone: ${zoneRes.zoneId}`);
    passed++;
  } else {
    console.error('[FAIL] Heartbeat or room join failed:', { pongRes, zoneRes });
  }

  // 3. New Flood Report (report:new)
  console.log('\n[3/10] Testing Real-Time Flood Report Submission (report:new)...');
  const reportPromiseA = waitForEvent(clientA, 'report:new');
  const reportPromiseB = waitForEvent(clientB, 'report:new');

  const reportRes = await apiRequest('/flood-reports', {
    method: 'POST',
    headers: { Authorization: `Bearer ${citizenToken}` },
    body: JSON.stringify({
      title: 'Stage 12 Real-Time Surge Report',
      description: 'Water level rising near Adyar bridge during high tide.',
      latitude: 13.0067,
      longitude: 80.2565,
      waterDepthCm: 45,
      severity: 'HIGH',
    }),
  });

  if (!reportRes.ok) {
    console.error('[FAIL] Could not create flood report via REST:', reportRes);
  }

  const [repReceivedA, repReceivedB] = await Promise.all([reportPromiseA, reportPromiseB]);
  if (repReceivedA && repReceivedB && repReceivedA.id === reportRes.data.data.id) {
    console.log(`[PASS] 'report:new' received on both clients for Report ID: ${repReceivedA.id} (${repReceivedA.title})`);
    passed++;
  } else {
    console.error('[FAIL] report:new event mismatch:', { repReceivedA, repReceivedB });
  }
  const createdReportId = reportRes.data.data.id;

  // 4. Report Verification & Status Change (report:status_change, report:verified, authority:action)
  console.log('\n[4/10] Testing Report Verification & Status Change (report:status_change & report:verified)...');
  const statusPromise = waitForEvent(clientB, 'report:status_change');
  const verifiedPromise = waitForEvent(clientB, 'report:verified');
  const authorityPromise = waitForEvent(clientA, 'authority:action');

  const verifyRes = await apiRequest(`/flood-reports/${createdReportId}/status`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${adminToken}` },
    body: JSON.stringify({
      status: 'VERIFIED',
      adminNotes: 'Field survey team confirmed 45cm water depth on Adyar bridge.',
    }),
  });

  if (!verifyRes.ok) {
    console.error('[FAIL] Could not verify report via REST:', verifyRes);
  }

  const [statusEvent, verifiedEvent, authAction] = await Promise.all([
    statusPromise,
    verifiedPromise,
    authorityPromise,
  ]);

  if (statusEvent.status === 'VERIFIED' && verifiedEvent.id === createdReportId && authAction.action === 'REPORT_STATUS_CHANGE') {
    console.log(`[PASS] 'report:status_change', 'report:verified', and 'authority:action' received successfully.`);
    passed++;
  } else {
    console.error('[FAIL] Report status change events mismatch:', { statusEvent, verifiedEvent, authAction });
  }

  // 5. Emergency Alert Broadcast (alert:broadcast & alert:new)
  console.log('\n[5/10] Testing New Emergency Alert Broadcast (alert:broadcast & alert:new)...');
  const alertBroadcastPromiseA = waitForEvent(clientA, 'alert:broadcast');
  const alertNewPromiseB = waitForEvent(clientB, 'alert:new');

  const alertRes = await apiRequest('/alerts', {
    method: 'POST',
    headers: { Authorization: `Bearer ${adminToken}` },
    body: JSON.stringify({
      title: 'CRITICAL FLASH FLOOD SURGE WARNING',
      message: 'Immediate evacuation advised for low-lying areas near Adyar basin.',
      severity: 'CRITICAL',
      location: 'Adyar Basin - South Chennai',
      recommendedAction: 'Relocate to nearest designated high-elevation shelter.',
      radiusKm: 5.0,
      evacuationRecommended: true,
      durationHours: 4,
    }),
  });

  if (!alertRes.ok) {
    console.error('[FAIL] Could not create alert via REST:', alertRes);
  }

  const [alertA, alertB] = await Promise.all([alertBroadcastPromiseA, alertNewPromiseB]);
  if (alertA && alertB && alertA.id === alertRes.data.data.id && alertA.severity === 'CRITICAL') {
    console.log(`[PASS] 'alert:broadcast' and 'alert:new' received on both clients. Alert: "${alertA.title}"`);
    passed++;
  } else {
    console.error('[FAIL] alert broadcast events mismatch:', { alertA, alertB });
  }
  const createdAlertId = alertRes.data.data.id;

  // 6. Alert Update & Deactivation (alert:deactivated & alert:expired)
  console.log('\n[6/10] Testing Alert Update & Deactivation (alert:deactivated & alert:expired)...');
  const deactPromiseA = waitForEvent(clientA, 'alert:deactivated');
  const expiredPromiseB = waitForEvent(clientB, 'alert:expired');

  const updateAlertRes = await apiRequest(`/alerts/${createdAlertId}`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${adminToken}` },
    body: JSON.stringify({
      status: 'EXPIRED',
      isActive: false,
    }),
  });

  if (!updateAlertRes.ok) {
    console.error('[FAIL] Could not update/expire alert via REST:', updateAlertRes);
  }

  const [deactEvent, expEvent] = await Promise.all([deactPromiseA, expiredPromiseB]);
  if (deactEvent.id === createdAlertId && expEvent.id === createdAlertId) {
    console.log(`[PASS] 'alert:deactivated' & 'alert:expired' received for Alert ID: ${deactEvent.id}`);
    passed++;
  } else {
    console.error('[FAIL] Alert deactivation events mismatch:', { deactEvent, expEvent });
  }

  // 7. Risk-Zone / Cloudburst Simulation Update (risk:updated & zone:updated)
  console.log('\n[7/10] Testing Risk-Zone & Simulation Telemetry (risk:updated & zone:updated)...');
  const riskPromiseA = waitForEvent(clientA, 'risk:updated');
  const simTickPromiseB = waitForEvent(clientB, 'simulation:tick');

  const simRes = await apiRequest('/simulation/cloudburst', {
    method: 'POST',
    body: JSON.stringify({
      zoneId: targetZoneId,
      rainfall1hMm: 95.0,
      rainfall3hMm: 155.0,
      riverWaterLevelM: 4.8,
      soilMoisturePct: 95.0,
    }),
  });

  if (!simRes.ok) {
    console.error('[FAIL] Cloudburst simulation failed:', simRes);
  }

  const [riskEvent, tickEvent] = await Promise.all([riskPromiseA, simTickPromiseB]);
  if (riskEvent && tickEvent && riskEvent.zone.id === targetZoneId) {
    console.log(`[PASS] 'risk:updated' & 'simulation:tick' received for ${riskEvent.zone.name} (Risk: ${riskEvent.zone.currentRiskLevel})`);
    passed++;
  } else {
    console.error('[FAIL] Simulation risk events mismatch:', { riskEvent, tickEvent });
  }

  // 8. AI Flood Prediction Update (prediction:new & prediction:updated)
  console.log('\n[8/10] Testing AI Flood Prediction Real-Time Pipeline (prediction:new)...');
  const predPromiseA = waitForEvent(clientA, 'prediction:new');
  const predPromiseB = waitForEvent(clientB, 'prediction:updated');

  const predRes = await apiRequest('/predict', {
    method: 'POST',
    body: JSON.stringify({
      latitude: targetZone ? targetZone.centerLat : 13.0827,
      longitude: targetZone ? targetZone.centerLng : 80.2707,
      rainfall_intensity: 65.0,
      cumulative_rainfall: 110.0,
      rainfall_duration_hrs: 2.0,
      temperature: 28.0,
      humidity: 82.0,
      river_water_level: 3.8,
      elevation: 4.5,
      historical_flood_frequency: 0.4,
      zone_id: targetZoneId,
    }),
  });

  if (!predRes.ok) {
    console.error('[FAIL] Prediction request failed:', predRes);
  }

  const [predA, predB] = await Promise.all([predPromiseA, predPromiseB]);
  if (predA && predB && predA.risk_level) {
    console.log(`[PASS] 'prediction:new' & 'prediction:updated' received. Risk: ${predA.risk_level}, Depth: ${predA.predicted_water_depth_cm}cm, Conf: ${predA.confidence}`);
    passed++;
  } else {
    console.error('[FAIL] Prediction events mismatch:', { predA, predB });
  }

  // 9. Shelter Capacity Update & Authority Actions (shelter:updated & authority:action)
  console.log('\n[9/10] Testing Shelter Real-Time Capacity Update (shelter:updated & authority:action)...');
  // First fetch a shelter ID
  const sheltersRes = await apiRequest('/shelters');
  const targetShelter = sheltersRes.data?.data?.[0];
  if (!targetShelter) {
    console.error('[FAIL] No shelters found for update test.');
  }

  const shelterPromiseA = waitForEvent(clientA, 'shelter:updated');
  const authShelterPromiseB = waitForEvent(clientB, 'authority:action');

  const updateShelterRes = await apiRequest(`/shelters/${targetShelter.id}`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${adminToken}` },
    body: JSON.stringify({
      capacityOccupied: targetShelter.capacityOccupied + 15,
    }),
  });

  if (!updateShelterRes.ok) {
    console.error('[FAIL] Could not update shelter via REST:', updateShelterRes);
  }

  const [shelterEvent, authShelterEvent] = await Promise.all([shelterPromiseA, authShelterPromiseB]);
  if (shelterEvent.id === targetShelter.id && authShelterEvent.action === 'SHELTER_UPDATED') {
    console.log(`[PASS] 'shelter:updated' and 'authority:action' received. Occupancy: ${shelterEvent.capacityOccupied}/${shelterEvent.capacityTotal}`);
    passed++;
  } else {
    console.error('[FAIL] Shelter update events mismatch:', { shelterEvent, authShelterEvent });
  }

  // 10. Reconnect Behavior
  console.log('\n[10/10] Testing Reconnect Behavior on Network Drop...');
  console.log('Deliberately disconnecting Client B...');
  const clientBDisconnectPromise = new Promise((resolve) => {
    clientB.once('disconnect', (reason) => {
      resolve(reason);
    });
  });
  clientB.disconnect();
  const disconnectReason = await clientBDisconnectPromise;
  console.log(`Client B disconnected (${disconnectReason}). Now reconnecting...`);

  const clientBReconnectPromise = waitForEvent(clientB, 'connection:ack');
  clientB.connect();
  const reconnectAck = await clientBReconnectPromise;

  if (reconnectAck && clientB.connected) {
    console.log(`[PASS] Client B successfully reconnected with new socket ID: ${clientB.id}`);

    // Verify post-reconnection event delivery
    const postReconPromise = waitForEvent(clientB, 'authority:action');
    await apiRequest(`/shelters/${targetShelter.id}`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ capacityOccupied: targetShelter.capacityOccupied }),
    });
    const postReconEvent = await postReconPromise;
    if (postReconEvent && postReconEvent.action === 'SHELTER_UPDATED') {
      console.log(`[PASS] Post-reconnection event received seamlessly without page reload.`);
      passed++;
    } else {
      console.error('[FAIL] Post-reconnect event failed:', postReconEvent);
    }
  } else {
    console.error('[FAIL] Reconnection failed:', reconnectAck);
  }

  // Clean up
  clientA.disconnect();
  clientB.disconnect();

  console.log('\n======================================================');
  console.log(` STAGE 12 VERIFICATION RESULT: ${passed}/${total} PASSED (${Math.round((passed / total) * 100)}%)`);
  console.log('======================================================');

  if (passed === total) {
    console.log('🌟 STAGE 12 IMPLEMENTATION COMPLETE & FULLY VERIFIED 🌟');
    process.exit(0);
  } else {
    console.error('❌ SOME TESTS FAILED');
    process.exit(1);
  }
}

runStage12Tests().catch((err) => {
  console.error('FATAL ERROR during test execution:', err);
  process.exit(1);
});
