import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Plug,
  Copy,
  Check,
  RefreshCw,
  Eye,
  EyeOff,
  Terminal,
  ArrowRight,
  ShieldAlert,
} from 'lucide-react';
import { toast } from 'sonner';
import { Page, PageHeader } from '@/components/layout/Page';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Avatar } from '@/components/ui/Avatar';
import { EmptyState } from '@/components/ui/EmptyState';
import { DialogContent, DialogClose, DialogRoot } from '@/components/ui/Dialog';
import { useMcpConnector, useRegenerateMcpToken, mcpUrl } from '@/lib/hooks/mcp';
import { isForbidden } from '@/lib/hooks/settings';
import { toastError } from '@/lib/toastError';
import { relativeFrom } from '@/lib/format';
import {
  MCP_GROUPS,
  MCP_BEHAVIORS,
  MCP_WORKFLOWS,
  MCP_TOOL_COUNT,
  type Bi,
} from './mcpCatalog';

const MASK = '•'.repeat(16);

export function McpPage() {
  const { t, i18n } = useTranslation();
  const lang: keyof Bi = i18n.language?.startsWith('ar') ? 'ar' : 'en';
  const { data: connector, error, isLoading } = useMcpConnector();
  const regenerateToken = useRegenerateMcpToken();
  const [reveal, setReveal] = useState(false);
  const [copied, setCopied] = useState(false);
  const [confirmRegenerate, setConfirmRegenerate] = useState(false);

  // The server hands the token over exactly once (at mint or regenerate time),
  // so hold on to whatever we were given for the rest of this page's life.
  const [mintedToken, setMintedToken] = useState<string | null>(null);
  const token = mintedToken ?? connector?.token ?? null;
  const endpoint = mcpUrl();
  const clients = connector?.clients ?? [];
  // Real state, not a decoration: green only once a client has actually checked in.
  const statusKey = isLoading || error ? 'disconnected' : clients.length > 0 ? 'connected' : 'idle';
  const statusTone = statusKey === 'connected' ? 'success' : statusKey === 'idle' ? 'accent' : 'neutral';
  const config = `{
  "mcpServers": {
    "banana-studio": {
      "type": "http",
      "url": "${endpoint}",
      "headers": {
        "Authorization": "Bearer ${token ? (reveal ? token : MASK) : `${connector?.prefix ?? ''}…`}"
      }
    }
  }
}`;

  const copyConfig = async () => {
    if (!token) return;
    const real = config.replace(MASK, token);
    try {
      await navigator.clipboard.writeText(real);
    } catch (err) {
      // Don't claim the config is on the clipboard when it isn't — the block
      // above stays selectable so the user can copy it by hand.
      toastError(err, 'mcp.copyFailed');
      return;
    }
    setCopied(true);
    toast.success(t('mcp.configCopied'));
    setTimeout(() => setCopied(false), 1600);
  };

  const regenerate = () => {
    regenerateToken.mutate(undefined, {
      onSuccess: (res) => {
        setMintedToken(res.token);
        setReveal(false);
        toast.success(t('mcp.regenerated'));
        setConfirmRegenerate(false);
      },
      onError: (err) => toastError(err, 'mcp.regenerateFailed'),
    });
  };

  // The connector hands out a token with full studio access, so the API keeps
  // it admin-only. Say so plainly instead of rendering an empty token field.
  if (isForbidden(error)) {
    return (
      <Page className="max-w-[960px]">
        <PageHeader title={t('mcp.title')} subtitle={t('mcp.subtitle')} />
        <EmptyState
          icon={<ShieldAlert className="size-6" />}
          title={t('mcp.adminOnly.title')}
          body={t('mcp.adminOnly.body')}
        />
      </Page>
    );
  }

  return (
    <Page className="max-w-[960px]">
      <PageHeader
        title={
          <span className="inline-flex items-center gap-2.5">
            {t('mcp.title')}
            <Badge tone={statusTone} dot>
              {t(`mcp.status.${statusKey}`)}
            </Badge>
          </span>
        }
        subtitle={t('mcp.subtitle')}
      />

      <div className="flex flex-col gap-5">
        {/* Intro band */}
        <div className="flex items-start gap-3 rounded-xl border border-primary/30 bg-primary-wash p-4">
          <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary text-on-primary">
            <Plug className="size-4.5" />
          </span>
          <p className="text-sm leading-relaxed text-ink">{t('mcp.intro')}</p>
        </div>

        {/* Connection config */}
        <section className="overflow-hidden rounded-xl border border-border bg-surface">
          <header className="flex items-center justify-between gap-3 border-b border-border px-5 py-3">
            <span className="inline-flex items-center gap-2 text-sm font-medium text-ink">
              <Terminal className="size-4 text-muted" />
              {t('mcp.configFor', { client: 'Claude Code' })}
            </span>
            <div className="flex items-center gap-1">
              {token && (
                <>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setReveal((v) => !v)}
                    iconStart={
                      reveal ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />
                    }
                  >
                    {reveal ? t('settings.api.hide') : t('settings.api.reveal')}
                  </Button>
                  <Button
                    size="sm"
                    variant={copied ? 'primary' : 'secondary'}
                    onClick={copyConfig}
                    iconStart={
                      copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />
                    }
                  >
                    {copied ? t('common.copied') : t('mcp.copyConfig')}
                  </Button>
                </>
              )}
            </div>
          </header>
          <pre className="overflow-x-auto bg-surface-2/50 p-5 font-mono text-[0.8125rem] leading-relaxed text-ink" dir="ltr">
            {config}
          </pre>
          {!token && (
            <p className="border-t border-border bg-warning-wash px-5 py-3 text-xs leading-relaxed text-warning">
              {t('mcp.tokenShownOnce')}
            </p>
          )}
          <div className="flex flex-col gap-3 border-t border-border p-4 sm:flex-row sm:items-end">
            <div className="flex-1">
              <label className="mb-1.5 block text-xs font-medium text-muted">{t('mcp.endpoint')}</label>
              <code className="block truncate rounded-md border border-border bg-surface px-3 py-2 font-mono text-sm text-ink" dir="ltr">
                {endpoint}
              </code>
            </div>
            <Button
              variant="ghost"
              onClick={() => setConfirmRegenerate(true)}
              iconStart={<RefreshCw className="size-4" />}
            >
              {t('mcp.regenerate')}
            </Button>
          </div>
        </section>

        {/* How it works — cross-cutting behaviors */}
        <section className="rounded-xl border border-border bg-surface p-5">
          <div className="mb-4">
            <h2 className="text-sm font-semibold text-ink-strong">{t('mcp.howItWorks')}</h2>
            <p className="mt-0.5 text-xs text-muted">{t('mcp.howItWorksSub')}</p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {MCP_BEHAVIORS.map((b, i) => (
              <div key={i} className="flex items-start gap-3 rounded-lg border border-border bg-surface-2/40 p-3.5">
                <span className="grid size-8 shrink-0 place-items-center rounded-md bg-primary-wash text-primary-text">
                  {b.icon}
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-medium text-ink">{b.title[lang]}</p>
                  <p className="mt-0.5 text-[0.8125rem] leading-relaxed text-muted">{b.body[lang]}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Tools — full catalog grouped */}
        <section className="rounded-xl border border-border bg-surface p-5">
          <div className="mb-4">
            <h2 className="text-sm font-semibold text-ink-strong">{t('mcp.tools')}</h2>
            <p className="mt-0.5 text-xs text-muted">
              {t('mcp.toolsSub', { count: MCP_TOOL_COUNT, groups: MCP_GROUPS.length })}
            </p>
          </div>
          <div className="flex flex-col gap-6">
            {MCP_GROUPS.map((g) => (
              <div key={g.id}>
                <div className="mb-2.5 flex items-start gap-2.5">
                  <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-md bg-surface-2 text-primary-text">
                    {g.icon}
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-semibold text-ink">{g.label[lang]}</h3>
                      <span className="rounded-full bg-surface-2 px-1.5 py-0.5 text-[0.625rem] font-medium text-muted tabular-nums">
                        {g.tools.length}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[0.8125rem] leading-relaxed text-muted">{g.intro[lang]}</p>
                  </div>
                </div>
                <ul className="grid gap-1.5">
                  {g.tools.map((tool) => (
                    <li
                      key={tool.name}
                      className="flex items-start gap-3 rounded-lg border border-border/70 bg-surface-2/30 px-3 py-2.5 transition-colors hover:border-border-strong"
                    >
                      <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-md bg-surface text-primary-text ring-1 ring-border">
                        {tool.icon}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                          <code className="font-mono text-[0.8125rem] font-medium text-ink" dir="ltr">
                            {tool.name}
                          </code>
                          {tool.params !== '—' && (
                            <code
                              className="truncate rounded bg-surface-2 px-1.5 py-0.5 font-mono text-[0.6875rem] text-faint"
                              dir="ltr"
                              title={tool.params}
                            >
                              ({tool.params})
                            </code>
                          )}
                        </div>
                        <p className="mt-1 text-[0.8125rem] leading-relaxed text-muted">{tool.desc[lang]}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        {/* Example workflows */}
        <section className="rounded-xl border border-border bg-surface p-5">
          <div className="mb-4">
            <h2 className="text-sm font-semibold text-ink-strong">{t('mcp.workflows')}</h2>
            <p className="mt-0.5 text-xs text-muted">{t('mcp.workflowsSub')}</p>
          </div>
          <div className="flex flex-col gap-3">
            {MCP_WORKFLOWS.map((w, i) => (
              <div key={i} className="rounded-lg border border-border bg-surface-2/40 p-3.5">
                <p className="text-sm font-medium text-ink">{w.title[lang]}</p>
                <p className="mt-0.5 text-[0.8125rem] leading-relaxed text-muted">{w.body[lang]}</p>
                <div className="mt-2.5 flex flex-wrap items-center gap-1.5" dir="ltr">
                  {w.chain.map((step, j) => (
                    <span key={j} className="inline-flex items-center gap-1.5">
                      <code className="rounded-md bg-surface px-2 py-1 font-mono text-[0.6875rem] text-primary-text ring-1 ring-border">
                        {step}
                      </code>
                      {j < w.chain.length - 1 && <ArrowRight className="size-3 text-faint" />}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Connected clients */}
        <section className="rounded-xl border border-border bg-surface p-5">
          <h2 className="mb-3 text-sm font-semibold text-ink-strong">{t('mcp.clients')}</h2>
          {clients.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted">{t('mcp.noClients')}</p>
          ) : (
            <ul className="flex flex-col gap-1">
              {clients.map((c) => (
                <li key={c.id} className="flex items-center gap-3 rounded-md px-2 py-2">
                  <Avatar name={c.name} hue={152} size={34} />
                  <div className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-ink">{c.name}</span>
                    <span className="text-xs text-muted">{c.app}</span>
                  </div>
                  <span className="inline-flex items-center gap-1.5 text-xs text-faint">
                    <span className="size-1.5 rounded-full bg-faint" />
                    {relativeFrom(new Date(c.lastSeenAt).getTime(), t)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <DialogRoot open={confirmRegenerate} onOpenChange={setConfirmRegenerate}>
        <DialogContent
          size="sm"
          title={t('mcp.regenerateTitle')}
          description={t('mcp.regenerateConfirm')}
        >
          <div className="mt-2 flex justify-end gap-2">
            <DialogClose asChild>
              <Button variant="secondary">{t('common.cancel')}</Button>
            </DialogClose>
            <Button variant="danger" loading={regenerateToken.isPending} onClick={regenerate}>
              {t('mcp.regenerate')}
            </Button>
          </div>
        </DialogContent>
      </DialogRoot>
    </Page>
  );
}
