import React, { useState, useEffect } from 'react';
import {
  X,
  PhoneCall,
  ShieldCheck,
  Building,
  HeartPulse,
  Flame,
  AlertCircle,
  Copy,
  Check,
} from 'lucide-react';
import { EmergencyContact } from '../../types';
import { shelterService } from '../../services/shelterService';

interface EmergencyContactsModalProps {
  onClose: () => void;
}

export const EmergencyContactsModal: React.FC<EmergencyContactsModalProps> = ({ onClose }) => {
  const [contacts, setContacts] = useState<EmergencyContact[]>([]);
  const [loading, setLoading] = useState(true);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    shelterService
      .getEmergencyContacts()
      .then((data) => setContacts(data))
      .catch((err) => console.warn('Failed to load emergency contacts:', err))
      .finally(() => setLoading(false));
  }, []);

  const handleCopy = (id: string, phone: string) => {
    navigator.clipboard.writeText(phone);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'NATIONAL':
      case 'RESPONSE_FORCE':
        return <ShieldCheck className="w-4 h-4 text-cyan-400" />;
      case 'STATE':
      case 'DISTRICT':
        return <Building className="w-4 h-4 text-indigo-400" />;
      case 'MEDICAL':
        return <HeartPulse className="w-4 h-4 text-emerald-400" />;
      case 'FIRE':
        return <Flame className="w-4 h-4 text-orange-400" />;
      default:
        return <PhoneCall className="w-4 h-4 text-slate-400" />;
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-2xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="p-5 border-b border-slate-800 bg-slate-950 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-red-950 border border-red-700 flex items-center justify-center text-red-400">
              <PhoneCall className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                Emergency Response Helplines & Contacts
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Official Indian disaster management, medical response, and SIH simulation desks
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Notice */}
        <div className="bg-cyan-950/40 border-b border-cyan-800/40 px-5 py-2.5 flex items-center gap-2 text-xs text-cyan-200">
          <ShieldCheck className="w-4 h-4 text-cyan-400 shrink-0" />
          <span>
            Numbers <strong>112</strong>, <strong>1070</strong>, <strong>1077</strong>, and <strong>108</strong> are verified statutory emergency hotlines in the Republic of India.
          </span>
        </div>

        {/* Contacts List */}
        <div className="p-5 overflow-y-auto space-y-3 flex-1">
          {loading ? (
            <div className="py-16 text-center text-slate-400 text-xs">
              Loading verified emergency directories...
            </div>
          ) : contacts.length === 0 ? (
            <div className="py-12 text-center text-slate-500 text-xs">
              No contacts loaded from backend.
            </div>
          ) : (
            contacts.map((contact) => (
              <div
                key={contact.id}
                className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between gap-4 hover:border-slate-700 transition-colors"
              >
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-lg bg-slate-900 border border-slate-700 flex items-center justify-center shrink-0 mt-0.5">
                    {getCategoryIcon(contact.category)}
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-white text-xs sm:text-sm">
                        {contact.name}
                      </span>
                      {contact.isOfficial ? (
                        <span className="px-1.5 py-0.2 rounded text-[9px] font-mono font-semibold bg-emerald-950 text-emerald-300 border border-emerald-800">
                          OFFICIAL
                        </span>
                      ) : (
                        <span className="px-1.5 py-0.2 rounded text-[9px] font-mono font-semibold bg-amber-950 text-amber-300 border border-amber-800">
                          DEMO DATA - SIH Prototype
                        </span>
                      )}
                      {contact.is24x7 && (
                        <span className="text-[10px] text-slate-500 font-mono">24x7 Active</span>
                      )}
                    </div>
                    <p className="text-xs text-slate-400 mt-0.5">{contact.description}</p>
                    {contact.notes && (
                      <p className="text-[10px] text-slate-500 font-mono mt-0.5">{contact.notes}</p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => handleCopy(contact.id, contact.phone)}
                    title="Copy Phone Number"
                    className="p-2 rounded-lg bg-slate-900 border border-slate-700 hover:border-slate-600 text-slate-300 transition-colors"
                  >
                    {copiedId === contact.id ? (
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </button>

                  <a
                    href={`tel:${contact.phone}`}
                    className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-mono font-bold flex items-center gap-1.5 transition-colors shadow-md shadow-emerald-950/40"
                  >
                    <PhoneCall className="w-3.5 h-3.5" />
                    <span>{contact.phone}</span>
                  </a>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-800 bg-slate-950 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium transition-colors"
          >
            Close Directory
          </button>
        </div>
      </div>
    </div>
  );
};
