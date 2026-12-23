/** Study groups: a shared name and code kept on this device. There is no server. */

export interface StudyGroup { code: string; name: string; createdAt: string; role: "creator" | "member"; }

const GROUPS_KEY = "joy-study-groups";
const LEGACY_KEY = "joy-study-group"; // a single group, before multiple were supported

export function getGroups(): StudyGroup[] {
  try {
    const saved = localStorage.getItem(GROUPS_KEY);
    if (saved) return JSON.parse(saved) as StudyGroup[];
    const legacy = localStorage.getItem(LEGACY_KEY);
    if (!legacy) return [];
    const groups = [JSON.parse(legacy) as StudyGroup];
    saveGroups(groups);
    localStorage.removeItem(LEGACY_KEY);
    return groups;
  } catch { return []; }
}

const saveGroups = (list: StudyGroup[]) => localStorage.setItem(GROUPS_KEY, JSON.stringify(list));

function addGroup(code: string, name: string, role: StudyGroup["role"]) {
  const groups = getGroups();
  if (groups.some((g) => g.code === code)) return;
  saveGroups([...groups, { code, name, role, createdAt: new Date().toISOString() }]);
}

export function createGroup(name: string) {
  const letters = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no I/1 or O/0
  const code = Array.from(crypto.getRandomValues(new Uint8Array(6)), (n) => letters[n % letters.length]).join("");
  addGroup(code, name, "creator");
}

export const joinGroup = (code: string, name: string) => addGroup(code, name || `Group ${code}`, "member");

export const leaveGroup = (code: string) => saveGroups(getGroups().filter((g) => g.code !== code));
