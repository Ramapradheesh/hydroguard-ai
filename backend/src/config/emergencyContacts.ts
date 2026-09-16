export interface EmergencyContact {
  id: string;
  name: string;
  category: 'NATIONAL' | 'STATE' | 'DISTRICT' | 'RESPONSE_FORCE' | 'MEDICAL' | 'FIRE' | 'DEMO_COMMUNITY';
  phone: string;
  description: string;
  is24x7: boolean;
  isOfficial: boolean;
  notes?: string;
}

/**
 * Authoritative Emergency Contact Directory
 * NOTE: All official numbers (112, 1070, 1077, 108, 101, 100, NDRF) are authentic Indian disaster & civic helplines.
 * Prototype community entries are transparently designated with "[DEMO DATA - SIH Prototype]".
 */
export const EMERGENCY_CONTACTS: EmergencyContact[] = [
  {
    id: 'contact-112',
    name: 'National Emergency Response System (ERSS)',
    category: 'NATIONAL',
    phone: '112',
    description: 'Unified single emergency helpline across India for Police, Fire, Ambulance, and Disaster Response.',
    is24x7: true,
    isOfficial: true,
  },
  {
    id: 'contact-1070',
    name: 'State Emergency Operation Centre (SEOC)',
    category: 'STATE',
    phone: '1070',
    description: 'Tamil Nadu Disaster Management Authority (TNDMA) Central Control Room.',
    is24x7: true,
    isOfficial: true,
  },
  {
    id: 'contact-1077',
    name: 'District Emergency Operation Centre (DEOC)',
    category: 'DISTRICT',
    phone: '1077',
    description: 'Greater Chennai District Collectorate Disaster Control Room & Flood Monitoring Center.',
    is24x7: true,
    isOfficial: true,
  },
  {
    id: 'contact-ndrf-1',
    name: 'National Disaster Response Force (NDRF HQ)',
    category: 'RESPONSE_FORCE',
    phone: '011-24363260',
    description: 'Ministry of Home Affairs NDRF National Command Center for flood rescue deployments.',
    is24x7: true,
    isOfficial: true,
  },
  {
    id: 'contact-ndrf-2',
    name: 'NDRF 04 Battalion Arakkonam (Chennai Rapid Unit)',
    category: 'RESPONSE_FORCE',
    phone: '+91 97110 77372',
    description: 'Regional quick-response boat rescue battalion stationed for northern coastal Tamil Nadu.',
    is24x7: true,
    isOfficial: true,
  },
  {
    id: 'contact-ambulance',
    name: 'Emergency Medical Services & Paramedic Ambulance',
    category: 'MEDICAL',
    phone: '108',
    description: 'Free emergency medical transit, triage resuscitation, and hospital evacuation dispatch.',
    is24x7: true,
    isOfficial: true,
  },
  {
    id: 'contact-fire',
    name: 'Fire & Rescue Services',
    category: 'FIRE',
    phone: '101',
    description: 'Tamil Nadu Fire and Rescue Services for flood entrapment extraction and drainage pumping.',
    is24x7: true,
    isOfficial: true,
  },
  // Clearly labeled demonstration entries
  {
    id: 'contact-demo-velachery',
    name: '[DEMO DATA - SIH Prototype] Velachery Community Relief Desk',
    category: 'DEMO_COMMUNITY',
    phone: '+91 94441 23456',
    description: 'Demonstration community hotline for simulated neighborhood sandbagging and elder relief dispatch.',
    is24x7: true,
    isOfficial: false,
    notes: 'Prototype demonstration contact. Not an operational government telephone line.',
  },
  {
    id: 'contact-demo-volunteer',
    name: '[DEMO DATA - SIH Prototype] Chennai Flood Volunteer Patrol',
    category: 'DEMO_COMMUNITY',
    phone: '+91 98401 98765',
    description: 'Demonstration citizen rescue boat volunteer network coordination desk.',
    is24x7: true,
    isOfficial: false,
    notes: 'Prototype demonstration contact. Not an operational government telephone line.',
  },
];
