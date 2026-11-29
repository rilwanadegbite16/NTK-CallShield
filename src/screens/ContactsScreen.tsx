import React, { useMemo, useState } from 'react';
import {
  ChevronRight,
  Contact,
  Copy,
  GitMerge,
  Grid,
  History,
  IdCard,
  List,
  MessageSquare,
  Phone,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldCheck,
  Sparkles,
  UserPlus,
  X,
} from 'lucide-react';
import { PremiumCard, StatusPillBadge } from '../components/SafetyUi';
import {
  computeContactAutoLabel,
  ContactAutoLabel,
} from '../domain/contactAutoLabeler';
import { ContactRecord } from '../domain/models';
import { PhoneNumberNormalizer } from '../domain/phoneNumberNormalizer';
import { useCallShield } from '../state/CallShieldContext';

interface ContactsScreenProps {
  onOpenMyCallerCard: () => void;
  onOpenDuplicateMerger: () => void;
  onOpenCallsForNumber: (num: string) => void;
}

type ContactFilterMode = 'ALL' | ContactAutoLabel | 'SAFE';

const ContactAvatar: React.FC<{ contact: ContactRecord; size?: number }> = ({
  contact,
  size = 44,
}) => {
  const initials =
    contact.displayName
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((s) => s[0].toUpperCase())
      .join('') || '?';

  return (
    <div
      style={{
        width: size,
        height: size,
        background: `linear-gradient(135deg, ${contact.avatarColorHex}, ${contact.avatarColorHex}b8)`,
      }}
      className="relative flex shrink-0 items-center justify-center overflow-hidden rounded-full text-sm font-bold text-white shadow-sm"
    >
      {contact.avatarUri ? (
        <img
          src={contact.avatarUri}
          alt={contact.displayName}
          className="h-full w-full object-cover"
        />
      ) : (
        <span>{initials}</span>
      )}
    </div>
  );
};

export const ContactsScreen: React.FC<ContactsScreenProps> = ({
  onOpenMyCallerCard,
  onOpenDuplicateMerger,
  onOpenCallsForNumber,
}) => {
  const {
    contacts,
    callLogs,
    settings,
    isVisualContactGrid,
    contactSearchQuery,
    duplicateGroups,
    exportedContactsJson,
    permissionStatus,
    isSyncingDeviceData,
    grantPermission,
    refreshPermissionsAndSyncDeviceData,
    toggleContactViewMode,
    updateContactSearch,
    saveContact,
    toggleContactWhitelist,
    exportContactsBackup,
    restoreContactsBackup,
    showMessage,
  } = useCallShield();

  const [selectedContactId, setSelectedContactId] = useState<number | null>(null);
  const [contactFilter, setContactFilter] = useState<ContactFilterMode>('ALL');
  const [showAddContact, setShowAddContact] = useState(false);
  const [showBackupDialog, setShowBackupDialog] = useState(false);
  const [restoreJsonInput, setRestoreJsonInput] = useState('');

  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newRole, setNewRole] = useState('');
  const [newSafe, setNewSafe] = useState(true);

  const duplicateGroupCount = Object.keys(duplicateGroups).length;

  const contactEntries = useMemo(() => {
    return contacts.map((contact) => ({
      contact,
      autoLabel: computeContactAutoLabel(contact, callLogs),
    }));
  }, [contacts, callLogs]);

  const filterCounts = useMemo(() => {
    let frequent = 0;
    let recent = 0;
    let fresh = 0;
    let safe = 0;
    for (const entry of contactEntries) {
      if (entry.autoLabel.primaryLabel === 'Frequent Caller') frequent += 1;
      else if (entry.autoLabel.primaryLabel === 'Recent Caller') recent += 1;
      else fresh += 1;
      if (entry.contact.isWhitelisted) safe += 1;
    }
    return {
      ALL: contactEntries.length,
      'Frequent Caller': frequent,
      'Recent Caller': recent,
      'New Contact': fresh,
      SAFE: safe,
    };
  }, [contactEntries]);

  const filteredContacts = useMemo(() => {
    const q = contactSearchQuery.trim().toLowerCase();
    const base = contactEntries.filter(({ contact: c, autoLabel }) => {
      const filterMatch =
        contactFilter === 'ALL'
          ? true
          : contactFilter === 'SAFE'
          ? c.isWhitelisted
          : autoLabel.primaryLabel === contactFilter;
      if (!filterMatch) return false;
      if (!q) return true;
      return (
        c.displayName.toLowerCase().includes(q) ||
        c.displayNumber.toLowerCase().includes(q) ||
        c.normalizedNumber.toLowerCase().includes(q) ||
        c.roleOrLabel.toLowerCase().includes(q) ||
        autoLabel.primaryLabel.toLowerCase().includes(q)
      );
    });
    return isVisualContactGrid
      ? base
      : [...base].sort((a, b) =>
          a.contact.displayName.toLowerCase().localeCompare(b.contact.displayName.toLowerCase())
        );
  }, [contactEntries, contactFilter, contactSearchQuery, isVisualContactGrid]);

  const handleDial = (c: ContactRecord) => {
    showMessage(`Ready to dial ${c.displayName} (${PhoneNumberNormalizer.formatForDisplay(c.normalizedNumber)})`);
  };

  const handleSms = (c: ContactRecord) => {
    showMessage(`Ready to message ${c.displayName}`);
  };

  const handleCopyBackup = async () => {
    if (!exportedContactsJson) return;
    try {
      await navigator.clipboard.writeText(exportedContactsJson);
    } catch {
      // Clipboard fallback silent
    }
    showMessage('Copied contacts backup');
  };

  return (
    <div className="relative space-y-4 pb-20">
      <header className="flex items-center justify-between gap-3 pt-1">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold text-[var(--shield-ink)]">Contacts</h1>
          <p className="truncate text-xs font-medium text-[var(--shield-verified)]">
            Stored only on your phone · Auto-labeled by call activity
          </p>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => refreshPermissionsAndSyncDeviceData(true)}
            aria-label="Sync contacts"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-[var(--shield-border)] bg-[var(--shield-surface)] text-[var(--shield-ink)] hover:border-[var(--shield-verified)]"
          >
            <RefreshCw className={`h-4 w-4 ${isSyncingDeviceData ? 'animate-spin' : ''}`} />
          </button>
          <button
            type="button"
            onClick={toggleContactViewMode}
            aria-label={isVisualContactGrid ? 'Alphabetical list view' : 'Visual photo grid'}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-[var(--shield-border)] bg-[var(--shield-surface)] text-[var(--shield-ink)] hover:border-[var(--shield-verified)]"
          >
            {isVisualContactGrid ? <List className="h-4 w-4" /> : <Grid className="h-4 w-4" />}
          </button>
        </div>
      </header>

      {/* Search Contacts Bar */}
      <div className="relative flex items-center">
        <Search className="pointer-events-none absolute left-3.5 h-4.5 w-4.5 text-[var(--shield-verified)]" />
        <input
          type="text"
          value={contactSearchQuery}
          onChange={(e) => updateContactSearch(e.target.value)}
          placeholder={`Search ${contacts.length} contacts or labels (e.g. Frequent Caller)...`}
          className="h-12 w-full rounded-2xl border border-[var(--shield-border)] bg-[var(--shield-surface)] pl-10 pr-4 text-sm text-[var(--shield-ink)] outline-none focus:border-[var(--shield-verified)]"
        />
      </div>

      {/* Auto-Label Filter Bar */}
      <div className="flex flex-wrap items-center gap-1.5">
        {(
          [
            ['ALL', 'All'],
            ['Frequent Caller', 'Frequent Caller'],
            ['Recent Caller', 'Recent Caller'],
            ['New Contact', 'New Contact'],
            ['SAFE', 'Safe List'],
          ] as Array<[ContactFilterMode, string]>
        ).map(([mode, label]) => {
          const active = contactFilter === mode;
          return (
            <button
              key={mode}
              type="button"
              onClick={() => setContactFilter(mode)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                active
                  ? 'border-[var(--shield-verified)] bg-[var(--shield-verified-bg)] text-[var(--shield-verified)]'
                  : 'border-[var(--shield-border)] bg-[var(--shield-surface)] text-[var(--shield-muted)] hover:text-[var(--shield-ink)]'
              }`}
            >
              {mode === 'Frequent Caller' && <Sparkles className="h-3 w-3" />}
              <span>
                {label} ({filterCounts[mode]})
              </span>
            </button>
          );
        })}
      </div>

      {/* Contacts Permission Prompt */}
      {!permissionStatus.hasContactsPermission && (
        <PremiumCard className="border-[var(--shield-verified)]/45 bg-[var(--shield-verified-bg)]/45 p-4 space-y-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--shield-verified-bg)] text-[var(--shield-verified)]">
              <Contact className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-[var(--shield-ink)]">
                Connect Your Phone Contacts
              </p>
              <p className="text-xs text-[var(--shield-muted)]">
                Show your saved numbers here and tap any number to inspect its call history. Read
                strictly on-device.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => grantPermission('hasContactsPermission')}
            className="h-11 w-full rounded-xl bg-[#0B7A69] text-sm font-semibold text-white hover:bg-[#095F52] whitespace-nowrap"
          >
            Allow Contacts Access
          </button>
        </PremiumCard>
      )}

      {/* Compact Obsidian My Caller Card Banner */}
      <button
        type="button"
        onClick={onOpenMyCallerCard}
        className="relative flex w-full items-center gap-3 overflow-hidden rounded-[20px] border border-white/15 px-4 py-3.5 text-left shadow-md"
        style={{
          background: 'linear-gradient(120deg, #09131D 0%, #0C2A2E 58%, #0B5C4E 100%)',
        }}
      >
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#2DD4BF]/15 text-[#2DD4BF]">
          <IdCard className="h-5 w-5" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-semibold tracking-wide text-[#5EEAD4]">
            My Caller Card
          </p>
          <p className="truncate text-sm font-bold text-white">
            {settings.myCallerCard.displayName}
          </p>
          <p className="truncate text-xs text-slate-300">{settings.myCallerCard.roleCompany}</p>
        </div>
        <span className="rounded-xl border border-white/20 bg-white/15 px-3 py-1.5 text-xs font-semibold text-white whitespace-nowrap shrink-0">
          Edit Card
        </span>
      </button>

      {/* 2-up Duplicates & Backup Cards */}
      <div className="grid grid-cols-2 gap-3">
        <PremiumCard onClick={onOpenDuplicateMerger} className="p-4 space-y-1.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--shield-caution-bg)] text-[var(--shield-caution)]">
            <GitMerge className="h-4.5 w-4.5" />
          </div>
          <p className="text-sm font-bold text-[var(--shield-ink)]">Tidy Duplicates</p>
          <p
            className="text-xs font-medium"
            style={{
              color:
                duplicateGroupCount === 0 ? 'var(--shield-verified)' : 'var(--shield-caution)',
            }}
          >
            {duplicateGroupCount === 0 ? 'All clean' : `${duplicateGroupCount} groups to merge`}
          </p>
        </PremiumCard>

        <PremiumCard
          onClick={() => {
            exportContactsBackup();
            setShowBackupDialog(true);
          }}
          className="p-4 space-y-1.5"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--shield-info-bg)] text-[var(--shield-info)]">
            <RotateCcw className="h-4.5 w-4.5" />
          </div>
          <p className="text-sm font-bold text-[var(--shield-ink)]">Safe Backup</p>
          <p className="text-xs text-[var(--shield-muted)]">Export &amp; restore</p>
        </PremiumCard>
      </div>

      {/* Contact List / Grid */}
      {filteredContacts.length === 0 ? (
        <PremiumCard className="bg-[var(--shield-surface-low)] p-6 text-center">
          <div className="mx-auto flex max-w-xs flex-col items-center gap-2">
            <Contact className="h-8 w-8 text-[var(--shield-verified)]" />
            <p className="text-sm font-bold text-[var(--shield-ink)]">
              {contactSearchQuery.trim() || contactFilter !== 'ALL'
                ? 'No contacts match this filter'
                : permissionStatus.hasContactsPermission
                ? 'No phone contacts with numbers found'
                : 'Contacts appear here once connected'}
            </p>
            <p className="text-xs text-[var(--shield-muted)]">
              Tap + below to add a contact or reset your filter.
            </p>
          </div>
        </PremiumCard>
      ) : isVisualContactGrid ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {filteredContacts.map(({ contact: c, autoLabel }) => {
            const expanded = selectedContactId === c.id;
            return (
              <PremiumCard
                key={c.id}
                onClick={() => setSelectedContactId(expanded ? null : c.id)}
                className={`p-3.5 flex flex-col items-center text-center gap-2 ${
                  expanded ? 'border-[var(--shield-verified)]' : ''
                }`}
              >
                <ContactAvatar contact={c} size={50} />
                <div className="w-full min-w-0">
                  <p className="truncate text-sm font-bold text-[var(--shield-ink)]">
                    {c.displayName}
                  </p>
                  <p className="truncate text-xs text-[var(--shield-muted)]">{c.roleOrLabel}</p>
                </div>
                <StatusPillBadge
                  text={
                    autoLabel.callCount > 0
                      ? `${autoLabel.primaryLabel} · ${autoLabel.callCount}`
                      : autoLabel.primaryLabel
                  }
                  tone={autoLabel.tone}
                />
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onOpenCallsForNumber(c.normalizedNumber);
                  }}
                  className="max-w-full truncate rounded-lg bg-[var(--shield-verified-bg)]/65 px-2 py-1 font-mono-tabular text-[11px] font-medium text-[var(--shield-verified)] hover:underline"
                >
                  {c.displayNumber}
                </button>

                {expanded && (
                  <div
                    className="w-full space-y-2 pt-1"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="flex justify-evenly">
                      <button
                        type="button"
                        onClick={() => handleDial(c)}
                        aria-label="Call"
                        className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--shield-verified-bg)] text-[var(--shield-verified)]"
                      >
                        <Phone className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSms(c)}
                        aria-label="Message"
                        className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--shield-info-bg)] text-[var(--shield-info)]"
                      >
                        <MessageSquare className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenCallsForNumber(c.normalizedNumber)}
                        aria-label="View Calls"
                        className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--shield-verified-bg)] text-[var(--shield-verified)]"
                      >
                        <History className="h-4 w-4" />
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleContactWhitelist(c)}
                      className="text-xs font-semibold text-[var(--shield-verified)] hover:underline"
                    >
                      {c.isWhitelisted ? 'Remove Safe List' : 'Add Safe List'}
                    </button>
                  </div>
                )}
              </PremiumCard>
            );
          })}
        </div>
      ) : (
        <div className="space-y-2.5">
          {filteredContacts.map(({ contact: c, autoLabel }) => (
            <PremiumCard
              key={c.id}
              onClick={() => onOpenCallsForNumber(c.normalizedNumber)}
              className="p-3.5"
            >
              <div className="flex items-center gap-3">
                <ContactAvatar contact={c} size={44} />
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="truncate text-sm font-bold text-[var(--shield-ink)]">
                      {c.displayName}
                    </p>
                    <StatusPillBadge
                      text={
                        autoLabel.callCount > 0
                          ? `${autoLabel.primaryLabel} · ${autoLabel.callCount}`
                          : autoLabel.primaryLabel
                      }
                      tone={autoLabel.tone}
                    />
                    {autoLabel.secondaryTag && (
                      <span className="text-[11px] font-semibold text-[var(--shield-verified)]">
                        · {autoLabel.secondaryTag}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="truncate font-mono-tabular text-xs font-semibold text-[var(--shield-verified)]">
                      {c.displayNumber}
                    </span>
                    <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[var(--shield-verified)]" />
                  </div>
                  <p className="truncate text-xs text-[var(--shield-muted)]">{c.roleOrLabel}</p>
                </div>

                <div
                  className="flex items-center gap-1 shrink-0"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    onClick={() => toggleContactWhitelist(c)}
                    aria-label="Toggle Safe List"
                    className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-[var(--shield-surface-low)]"
                    style={{
                      color: c.isWhitelisted ? 'var(--shield-verified)' : 'var(--shield-muted)',
                    }}
                  >
                    <ShieldCheck className="h-5 w-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDial(c)}
                    aria-label="Call"
                    className="flex h-10 w-10 items-center justify-center rounded-full text-[var(--shield-verified)] hover:bg-[var(--shield-surface-low)]"
                  >
                    <Phone className="h-5 w-5" />
                  </button>
                </div>
              </div>
            </PremiumCard>
          ))}
        </div>
      )}

      {/* Add Contact FAB */}
      <button
        type="button"
        onClick={() => setShowAddContact(true)}
        aria-label="Add Contact"
        className="fixed bottom-20 right-5 md:bottom-6 md:right-8 z-30 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#0D9488] text-white shadow-lg hover:bg-[#0F766E] transition-colors"
      >
        <UserPlus className="h-6 w-6" />
      </button>

      {/* Add Contact Modal */}
      {showAddContact && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 p-3 sm:p-4 backdrop-blur-[2px]"
          onClick={() => setShowAddContact(false)}
        >
          <div
            className="w-full max-w-md rounded-3xl border border-[var(--shield-border)] bg-[var(--shield-surface)] p-5 shadow-2xl space-y-3.5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-xl font-bold text-[var(--shield-ink)]">Add Contact</h3>
              <button
                type="button"
                onClick={() => setShowAddContact(false)}
                className="rounded-full p-1 text-[var(--shield-muted)]"
                aria-label="Close"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Name"
              className="h-11 w-full rounded-xl border border-[var(--shield-border)] bg-[var(--shield-surface-low)] px-3.5 text-sm text-[var(--shield-ink)] outline-none focus:border-[var(--shield-verified)]"
            />
            <input
              type="text"
              value={newPhone}
              onChange={(e) => setNewPhone(e.target.value)}
              placeholder="Phone Number"
              className="h-11 w-full rounded-xl border border-[var(--shield-border)] bg-[var(--shield-surface-low)] px-3.5 font-mono-tabular text-sm text-[var(--shield-ink)] outline-none focus:border-[var(--shield-verified)]"
            />
            <input
              type="text"
              value={newRole}
              onChange={(e) => setNewRole(e.target.value)}
              placeholder="Relationship or Note"
              className="h-11 w-full rounded-xl border border-[var(--shield-border)] bg-[var(--shield-surface-low)] px-3.5 text-sm text-[var(--shield-ink)] outline-none focus:border-[var(--shield-verified)]"
            />
            <label className="flex items-center justify-between gap-3 rounded-xl bg-[var(--shield-surface-low)] px-3.5 py-2.5">
              <span className="text-sm font-medium text-[var(--shield-ink)]">
                Always allow on Safe List
              </span>
              <input
                type="checkbox"
                checked={newSafe}
                onChange={(e) => setNewSafe(e.target.checked)}
                className="h-4 w-4 accent-[#0D9488]"
              />
            </label>
            <button
              type="button"
              disabled={!newName.trim() || !newPhone.trim()}
              onClick={() => {
                saveContact(newName, newPhone, newRole, newSafe);
                setNewName('');
                setNewPhone('');
                setNewRole('');
                setNewSafe(true);
                setShowAddContact(false);
              }}
              className="flex h-12 w-full items-center justify-center gap-1.5 rounded-2xl bg-[#0D9488] text-sm font-semibold text-white hover:bg-[#0F766E] disabled:opacity-40 whitespace-nowrap"
            >
              <Plus className="h-4.5 w-4.5" />
              <span>Save Contact</span>
            </button>
          </div>
        </div>
      )}

      {/* Backup & Restore Dialog */}
      {showBackupDialog && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 p-3 sm:p-4 backdrop-blur-[2px]"
          onClick={() => setShowBackupDialog(false)}
        >
          <div
            className="w-full max-w-md rounded-3xl border border-[var(--shield-border)] bg-[var(--shield-surface)] p-5 shadow-2xl space-y-3.5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-[var(--shield-ink)]">Backup &amp; Restore</h3>
              <button
                type="button"
                onClick={() => setShowBackupDialog(false)}
                className="rounded-full p-1 text-[var(--shield-muted)]"
                aria-label="Close"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="text-xs text-[var(--shield-muted)]">
              Saved locally ({contacts.length} contacts). Nothing leaves your phone.
            </p>
            <pre className="h-24 overflow-auto rounded-xl bg-[var(--shield-surface-low)] p-3 font-mono-tabular text-[11px] text-[var(--shield-ink)]">
              {exportedContactsJson?.slice(0, 380)}
              {(exportedContactsJson?.length ?? 0) > 380 ? '\n...' : ''}
            </pre>
            <button
              type="button"
              onClick={handleCopyBackup}
              className="flex h-10 w-full items-center justify-center gap-1.5 rounded-xl border border-[var(--shield-border)] text-xs font-semibold text-[var(--shield-ink)] hover:bg-[var(--shield-surface-low)] whitespace-nowrap"
            >
              <Copy className="h-4 w-4" />
              <span>Copy Backup Text</span>
            </button>
            <textarea
              rows={2}
              value={restoreJsonInput}
              onChange={(e) => setRestoreJsonInput(e.target.value)}
              placeholder="Paste backup text to restore"
              className="w-full rounded-xl border border-[var(--shield-border)] bg-[var(--shield-surface-low)] p-3 font-mono-tabular text-xs text-[var(--shield-ink)] outline-none focus:border-[var(--shield-verified)]"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowBackupDialog(false)}
                className="h-10 rounded-xl px-4 text-xs font-semibold text-[var(--shield-muted)]"
              >
                Close
              </button>
              <button
                type="button"
                disabled={!restoreJsonInput.trim()}
                onClick={() => {
                  restoreContactsBackup(restoreJsonInput);
                  setRestoreJsonInput('');
                  setShowBackupDialog(false);
                }}
                className="h-10 rounded-xl bg-[#0D9488] px-5 text-xs font-semibold text-white disabled:opacity-40 whitespace-nowrap"
              >
                Restore
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
