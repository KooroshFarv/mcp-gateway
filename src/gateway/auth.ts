import { readFile } from 'node:fs/promises';
import { createHash, timingSafeEqual } from 'node:crypto';
import { fileURLToPath } from 'node:url';

type UserPolicy = { keyHash?: string; allow: string[]; deny?: string[]}
type Policy = { users: Record<string, UserPolicy>}

const projectRoot = fileURLToPath(new URL('../../', import.meta.url))
let policy: Policy = { users: {}}

export async function loadPolicy() {
    policy = JSON.parse(await readFile(`${projectRoot}policy.json`, 'utf8'))
    console.error(`[gateway] policy loaded for: ${Object.keys(policy.users).join(', ')}`)
}

function sha256(text:string) {
    return createHash('sha256').update(text).digest('hex')
}

export function authenticate(key: string): string | null {
  const hash = Buffer.from(sha256(key));
  for (const [name, user] of Object.entries(policy.users)) {
    if (!user.keyHash) continue;
    const expected = Buffer.from(user.keyHash);
    if (expected.length === hash.length && timingSafeEqual(expected, hash)) return name;
  }
  return null;
}

function matches(pattern: string, toolName: string) {
  const escaped = pattern.split('*').map((part) => part.replace(/[.+?^${}()|[\]\\]/g, '\\$&'));
  return new RegExp('^' + escaped.join('.*') + '$').test(toolName);
}

export function isAllowed(userName: string, toolName: string): boolean {
  const user = policy.users[userName];
  if (!user) return false;                                       
  if (user.deny?.some((p) => matches(p, toolName))) return false;   
  return user.allow.some((p) => matches(p, toolName));              
}