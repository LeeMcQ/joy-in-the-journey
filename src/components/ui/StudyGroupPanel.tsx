import { useState } from "react";
import { LogOut, Share2, Users, X } from "lucide-react";
import { showToast } from "@/components/ui/Toast";
import { createGroup, getGroups, joinGroup, leaveGroup } from "@/lib/studyGroups";
import { formatGroupInvite, shareOrCopy } from "@/lib/sharing";

/** "widget": a row that opens the manager in a sheet. "full": the manager itself. */
export function StudyGroupPanel({ variant }: { variant: "widget" | "full" }) {
  const [groups, setGroups] = useState(getGroups);
  const [open, setOpen] = useState(false);
  const manager = <GroupManager groups={groups} refresh={() => setGroups(getGroups())} />;
  if (variant === "full") return manager;

  return (
    <>
      <button onClick={() => setOpen(true)} className="flex min-h-14 items-center gap-3 border-y border-theme text-left">
        <Users size={18} className="text-muted" />
        <span className="min-w-0 flex-1 truncate text-sm font-semibold text-primary">
          {groups.length ? groups.map((g) => g.name).join(", ") : "Study with a group"}
        </span>
        <span className="text-sm text-gold-accessible">{groups.length ? "Manage" : "Set up"}</span>
      </button>
      {open && (
        <div className="fixed inset-0 z-[150]" role="dialog" aria-modal="true" aria-label="Study groups">
          <div className="absolute inset-0 bg-black/60" onClick={() => setOpen(false)} />
          <div className="sheet px-5 pb-8 pt-4">
            <div className="mb-2 flex items-center justify-between">
              <h2 className="font-display text-xl font-bold">Study groups</h2>
              <button onClick={() => setOpen(false)} className="icon-btn text-muted" aria-label="Close"><X size={18} /></button>
            </div>
            {manager}
          </div>
        </div>
      )}
    </>
  );
}

function GroupManager({ groups, refresh }: { groups: ReturnType<typeof getGroups>; refresh: () => void }) {
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const joining = code.length > 0;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (joining) joinGroup(code, name.trim());
    else createGroup(name.trim());
    setName(""); setCode("");
    refresh();
  };

  return (
    <div className="flex flex-col gap-3">
      <p className="text-xs text-muted">A group is a name and code you share with your class. Answers and progress stay on each person's device.</p>
      {groups.map((g) => (
        <div key={g.code} className="flex items-center border-b border-theme">
          <div className="min-w-0 flex-1 py-2">
            <p className="truncate text-sm font-semibold text-primary">{g.name}</p>
            <p className="font-mono text-xs text-muted">{g.code}</p>
          </div>
          <button onClick={() => shareOrCopy(formatGroupInvite(g), showToast)} className="icon-btn text-gold-accessible" aria-label={`Invite to ${g.name}`}><Share2 size={16} /></button>
          <button onClick={() => { if (confirm(`Leave ${g.name}?`)) { leaveGroup(g.code); refresh(); } }} className="icon-btn text-muted" aria-label={`Leave ${g.name}`}><LogOut size={16} /></button>
        </div>
      ))}
      <form onSubmit={submit} className="flex flex-col gap-2">
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Group name" aria-label="Group name" maxLength={50} className="input" />
        <input value={code} onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6))} placeholder="Code, if you were given one" aria-label="Group code" className="input" />
        <button disabled={joining ? code.length !== 6 : !name.trim()} className="btn-secondary disabled:opacity-40">{joining ? "Join group" : "Create group"}</button>
      </form>
    </div>
  );
}
