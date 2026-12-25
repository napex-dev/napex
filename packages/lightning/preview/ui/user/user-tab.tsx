// The User tab: the project's own user, an existing one, or a profile with permission sets, groups and a role.
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useEffect, useState } from 'react';
import { Choose } from '@/components/choose';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Field, FieldGroup, FieldLabel, FieldLegend, FieldSet } from '@/components/ui/field';
import type { Changes, Choices, Scenario } from '@/lib/types';

type Mode = '' | 'user' | 'profile';
const NOBODY = { user: '', profile: '', permsets: '', psgs: '', role: '' };
const listed = (names: string[]) => [{ label: '—', value: '' }, ...names.map((n) => ({ label: n, value: n }))];

function Several({ label, names, chosen, setChosen }: { label: string; names: string[]; chosen: string[]; setChosen(names: string[]): void }) {
  if (!names.length) return null;
  return (
    <FieldSet className="gap-2">
      <FieldLegend variant="label">{label}</FieldLegend>
      <div className="flex max-h-40 flex-col gap-2 overflow-auto rounded-lg border p-3">
        {names.map((name) => (
          <Field key={name} orientation="horizontal">
            <Checkbox id={`${label}-${name}`} checked={chosen.includes(name)} onCheckedChange={(on) => setChosen(on ? [...chosen, name] : chosen.filter((n) => n !== name))} />
            <FieldLabel htmlFor={`${label}-${name}`} className="font-normal">
              {name}
            </FieldLabel>
          </Field>
        ))}
      </div>
    </FieldSet>
  );
}

interface Props {
  shown: Scenario;
  choices: Choices;
  set(changes: Changes): void;
}

export function UserTab({ shown, choices, set }: Props) {
  const user = shown.user;
  const held = JSON.stringify(user ?? null);
  const [mode, setMode] = useState<Mode>('');
  const [profile, setProfile] = useState('');
  const [permsets, setPermsets] = useState<string[]>([]);
  const [psgs, setPsgs] = useState<string[]>([]);
  const [role, setRole] = useState('');
  useEffect(() => {
    const among = (names: string[], picked: string[] = []) => names.filter((n) => picked.some((p) => p.toLowerCase() === n.toLowerCase()));
    setMode(user?.username ? 'user' : user?.profile || new URLSearchParams(location.search).has('profile') ? 'profile' : '');
    setProfile(user?.profile ?? '');
    setPermsets(among(choices.permissionSets, user?.permissionSets));
    setPsgs(among(choices.permissionSetGroups, user?.permissionSetGroups));
    setRole(user?.role ?? '');
  }, [held]);

  return (
    <FieldGroup className="gap-5 p-4 pt-1">
      {choices.problem && (
        <Alert variant="destructive">
          <AlertDescription className="wrap-anywhere">The users could not be listed: {choices.problem}</AlertDescription>
        </Alert>
      )}
      <Field>
        <FieldLabel htmlFor="run-as">Run calls as</FieldLabel>
        <Choose
          id="run-as"
          label="Run calls as"
          value={mode}
          options={[
            { label: 'The project user', value: '' },
            { label: 'An existing user', value: 'user' },
            { label: 'A profile', value: 'profile' },
          ]}
          onChange={(next) => {
            setMode(next as Mode);
            if (!next) set({ ...NOBODY, user: null });
          }}
        />
      </Field>
      {mode === 'user' && (
        <Field>
          <FieldLabel htmlFor="user">User</FieldLabel>
          <Choose id="user" label="User" value={user?.username ?? ''} options={[{ label: '—', value: '' }, ...choices.users.map((u) => ({ label: u.profile ? `${u.name} (${u.profile})` : u.name, value: u.username }))]} onChange={(username) => set({ ...NOBODY, user: username })} />
        </Field>
      )}
      {mode === 'profile' && (
        <>
          <Field>
            <FieldLabel htmlFor="profile">Profile</FieldLabel>
            <Choose id="profile" label="Profile" value={profile} options={listed(choices.profiles)} onChange={setProfile} />
          </Field>
          <Several label="Permission sets" names={choices.permissionSets} chosen={permsets} setChosen={setPermsets} />
          <Several label="Set groups" names={choices.permissionSetGroups} chosen={psgs} setChosen={setPsgs} />
          {choices.roles.length > 0 && (
            <Field>
              <FieldLabel htmlFor="role">Role</FieldLabel>
              <Choose id="role" label="Role" value={role} options={listed(choices.roles)} onChange={setRole} />
            </Field>
          )}
          <Button className="self-start" disabled={!profile} onClick={() => set({ ...NOBODY, profile, permsets: permsets.join(','), psgs: psgs.join(','), role })}>
            Run as this
          </Button>
        </>
      )}
      {!choices.users.length && !choices.profiles.length && <p className="text-muted-foreground">The org names no users or profiles to choose from.</p>}
      <p className="text-muted-foreground">
        {shown.previewUser && `Calls run as ${shown.previewUser.name}. `}
        Missing class, object or field access fails as in the org.
      </p>
    </FieldGroup>
  );
}
