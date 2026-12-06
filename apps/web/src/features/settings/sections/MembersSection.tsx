import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { UserPlus, Trash2, Copy, Check, KeyRound } from 'lucide-react';
import { toast } from 'sonner';
import { SettingsBlock } from './SettingsBlock';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui/Select';
import { Field } from '@/components/ui/Field';
import { Input } from '@/components/ui/Input';
import { DialogContent, DialogRoot, DialogClose } from '@/components/ui/Dialog';
import {
  useMembers,
  useAddMember,
  useSetRole,
  useRemoveMember,
  type AddedMember,
} from '@/lib/hooks/members';
import { toastError } from '@/lib/toastError';
import type { Member, MemberRole } from '@/lib/types';

const roleTone: Record<MemberRole, 'primary' | 'accent' | 'neutral'> = {
  owner: 'primary',
  admin: 'accent',
  member: 'neutral',
  viewer: 'neutral',
};

const assignableRoles: MemberRole[] = ['admin', 'member', 'viewer'];

export function MembersSection() {
  const { t } = useTranslation();
  const { data: members = [] } = useMembers();
  const addMember = useAddMember();
  const setRole = useSetRole();
  const remove = useRemoveMember();
  const [open, setOpen] = useState(false);
  // Shown exactly once, straight after creation — the API never returns it again.
  const [created, setCreated] = useState<AddedMember | null>(null);
  const [pendingRemove, setPendingRemove] = useState<Member | null>(null);

  const confirmRemove = () => {
    if (!pendingRemove) return;
    remove.mutate(pendingRemove.id, {
      onSuccess: () => {
        toast.success(t('settings.members.removed'));
        setPendingRemove(null);
      },
      onError: (err) => toastError(err, 'settings.members.removeFailed'),
    });
  };

  return (
    <SettingsBlock title={t('settings.members.title')} description={t('settings.members.hint')}>
      <ul className="-mx-1 flex flex-col">
        {members.map((m) => (
          <li
            key={m.id}
            className="group flex items-center gap-3 rounded-lg px-1 py-2.5 transition-colors hover:bg-surface-2"
          >
            <Avatar name={m.name} hue={m.hue} size={38} />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className="truncate text-sm font-medium text-ink">{m.name}</span>
                {m.you && <span className="text-xs text-faint">· {t('settings.members.you')}</span>}
                {m.mustChangePassword && (
                  <Badge tone="neutral">{t('settings.members.mustChange')}</Badge>
                )}
              </div>
              <span className="truncate text-xs text-muted">{m.email}</span>
            </div>

            {m.role === 'owner' ? (
              <Badge tone={roleTone[m.role]}>{t(`settings.members.roles.${m.role}`)}</Badge>
            ) : (
              <>
                <div className="w-32">
                  <Select
                    aria-label={t('settings.members.role')}
                    value={m.role}
                    onChange={(e) =>
                      setRole.mutate(
                        { id: m.id, role: e.target.value as MemberRole },
                        { onError: (err) => toastError(err, 'settings.members.roleFailed') },
                      )
                    }
                    options={assignableRoles.map((r) => ({
                      value: r,
                      label: t(`settings.members.roles.${r}`),
                    }))}
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setPendingRemove(m)}
                  className="grid size-8 shrink-0 place-items-center rounded-md text-muted opacity-0 transition-opacity hover:bg-danger-wash hover:text-danger group-hover:opacity-100 focus-visible:opacity-100"
                  aria-label={t('settings.members.remove')}
                >
                  <Trash2 className="size-4" />
                </button>
              </>
            )}
          </li>
        ))}
      </ul>

      <div>
        <DialogRoot open={open} onOpenChange={setOpen}>
          <Button
            variant="secondary"
            iconStart={<UserPlus className="size-4" />}
            onClick={() => setOpen(true)}
          >
            {t('settings.members.invite')}
          </Button>
          <AddDialog
            pending={addMember.isPending}
            onAdd={(name, email, role) => {
              addMember.mutate(
                { name, email, role },
                {
                  onSuccess: (member) => {
                    toast.success(t('settings.members.added'));
                    setOpen(false);
                    if (member.temporaryPassword) setCreated(member);
                  },
                  onError: (err) => toastError(err, 'settings.members.addFailed'),
                },
              );
            }}
          />
        </DialogRoot>
      </div>

      <DialogRoot open={!!created} onOpenChange={(v) => !v && setCreated(null)}>
        {created?.temporaryPassword && (
          <TemporaryPasswordDialog member={created} onDone={() => setCreated(null)} />
        )}
      </DialogRoot>

      <DialogRoot open={!!pendingRemove} onOpenChange={(v) => !v && setPendingRemove(null)}>
        {pendingRemove && (
          <DialogContent
            size="sm"
            title={t('settings.members.remove')}
            description={t('settings.members.removeConfirm', { name: pendingRemove.name })}
          >
            <div className="mt-2 flex justify-end gap-2">
              <DialogClose asChild>
                <Button variant="secondary">{t('common.cancel')}</Button>
              </DialogClose>
              <Button variant="danger" loading={remove.isPending} onClick={confirmRemove}>
                {t('settings.members.remove')}
              </Button>
            </div>
          </DialogContent>
        )}
      </DialogRoot>
    </SettingsBlock>
  );
}

/**
 * The server generates the first password and returns it once. If this dialog is
 * dismissed without copying it, the only way back is to remove and re-add the
 * member — so say that plainly rather than hiding it behind a tooltip.
 */
function TemporaryPasswordDialog({
  member,
  onDone,
}: {
  member: AddedMember;
  onDone: () => void;
}) {
  const { t } = useTranslation();
  const [copied, setCopied] = useState(false);
  const password = member.temporaryPassword ?? '';

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(password);
    } catch (err) {
      toastError(err, 'settings.members.tempCopyFailed');
      return;
    }
    setCopied(true);
    toast.success(t('common.copied'));
    setTimeout(() => setCopied(false), 1600);
  };

  return (
    <DialogContent
      title={t('settings.members.tempTitle')}
      description={t('settings.members.tempBody', { name: member.name })}
    >
      <div className="flex flex-col gap-3">
        <Field label={t('settings.members.tempLabel')}>
          {({ id }) => (
            <div className="flex gap-2">
              <Input
                id={id}
                readOnly
                dir="ltr"
                value={password}
                iconStart={<KeyRound className="size-4" />}
                onFocus={(e) => e.currentTarget.select()}
              />
              <Button
                variant={copied ? 'primary' : 'secondary'}
                onClick={copy}
                iconStart={copied ? <Check className="size-4" /> : <Copy className="size-4" />}
              >
                {copied ? t('common.copied') : t('common.copy')}
              </Button>
            </div>
          )}
        </Field>
        <p className="rounded-md bg-warning-wash px-3 py-2 text-xs leading-relaxed text-warning">
          {t('settings.members.tempMustChange')}
        </p>
      </div>
      <div className="mt-6 flex justify-end">
        <Button variant="primary" onClick={onDone}>
          {t('common.done')}
        </Button>
      </div>
    </DialogContent>
  );
}

function AddDialog({
  onAdd,
  pending,
}: {
  onAdd: (name: string, email: string, role: MemberRole) => void;
  pending: boolean;
}) {
  const { t } = useTranslation();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<MemberRole>('member');

  const valid = name.trim().length > 1 && /.+@.+\..+/.test(email);

  return (
    <DialogContent
      title={t('settings.members.inviteTitle')}
      description={t('settings.members.inviteBody')}
    >
      <div className="flex flex-col gap-4">
        <Field label={t('settings.members.name')}>
          {({ id }) => (
            <Input
              id={id}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t('settings.members.namePlaceholder')}
            />
          )}
        </Field>
        <Field label={t('settings.members.email')}>
          {({ id }) => (
            <Input
              id={id}
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={t('auth.emailPlaceholder')}
              dir="ltr"
            />
          )}
        </Field>
        <Field label={t('settings.members.role')}>
          {({ id }) => (
            <Select
              id={id}
              value={role}
              onChange={(e) => setRole(e.target.value as MemberRole)}
              options={assignableRoles.map((r) => ({
                value: r,
                label: t(`settings.members.roles.${r}`),
              }))}
            />
          )}
        </Field>
      </div>
      <div className="mt-6 flex justify-end gap-2">
        <DialogClose asChild>
          <Button variant="ghost">{t('common.cancel')}</Button>
        </DialogClose>
        <Button
          variant="primary"
          disabled={!valid}
          loading={pending}
          onClick={() => onAdd(name.trim(), email.trim(), role)}
        >
          {t('settings.members.send')}
        </Button>
      </div>
    </DialogContent>
  );
}
