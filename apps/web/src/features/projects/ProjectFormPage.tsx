import { useEffect } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowLeft, ArrowRight, Palette } from 'lucide-react';
import { toast } from 'sonner';
import { Page, PageHeader } from '@/components/layout/Page';
import { Field } from '@/components/ui/Field';
import { Input, Textarea } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Button } from '@/components/ui/Button';
import { useCreateProject, useProject, useUpdateProject } from '@/lib/hooks/projects';
import type { ProjectStatus } from '@/lib/types';
import { toastError } from '@/lib/toastError';

const STATUSES: ProjectStatus[] = ['active', 'draft', 'archived'];

const schema = z.object({
  name: z.string().min(2),
  clientName: z.string().min(2),
  clientDetails: z.string().optional(),
  status: z.enum(['active', 'draft', 'archived']),
});
type FormValues = z.infer<typeof schema>;

export function ProjectFormPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { id } = useParams();
  const editing = !!id;
  const { data: existing } = useProject(id);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { name: '', clientName: '', clientDetails: '', status: 'active' },
  });

  useEffect(() => {
    if (!existing) return;
    reset({
      name: existing.name,
      clientName: existing.clientName,
      clientDetails: existing.clientDetails ?? '',
      status: existing.status,
    });
  }, [existing, reset]);

  const createProject = useCreateProject();
  const updateProject = useUpdateProject(id ?? '');

  const onSubmit = async (values: FormValues) => {
    try {
      if (editing) {
        await updateProject.mutateAsync(values);
        toast.success(t('common.saved'));
        navigate(`/projects/${id}`);
      } else {
        const created = await createProject.mutateAsync(values);
        toast.success(t('projects.form.create'));
        navigate(`/projects/${created.id}`);
      }
    } catch (err) {
      toastError(err);
    }
  };

  return (
    <Page className="max-w-[960px]">
      <button
        type="button"
        onClick={() => navigate(-1)}
        className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted transition-colors hover:text-ink"
      >
        <ArrowLeft className="size-4 rtl:rotate-180" />
        {t('common.back')}
      </button>

      <PageHeader
        title={editing ? t('projects.form.editTitle') : t('projects.form.createTitle')}
      />

      <form onSubmit={handleSubmit(onSubmit)} className="grid gap-8 lg:grid-cols-[1fr_minmax(280px,360px)]">
        <div className="flex flex-col gap-5">
          <Field label={t('projects.form.projectName')} error={errors.name && t('common.required')}>
            {({ id: fid }) => (
              <Input id={fid} placeholder={t('projects.form.projectNamePlaceholder')} invalid={!!errors.name} {...register('name')} />
            )}
          </Field>
          <Field label={t('projects.form.clientName')} error={errors.clientName && t('common.required')}>
            {({ id: fid }) => (
              <Input id={fid} placeholder={t('projects.form.clientNamePlaceholder')} invalid={!!errors.clientName} {...register('clientName')} />
            )}
          </Field>
          {/* The projects list filters by status, so it has to be settable
              here — otherwise the Draft and Archived filters match nothing. */}
          <Field label={t('projects.form.status')}>
            {({ id: fid }) => (
              <Select
                id={fid}
                {...register('status')}
                options={STATUSES.map((v) => ({
                  value: v,
                  label: t(`projects.status.${v}`),
                }))}
              />
            )}
          </Field>
          <Field
            label={t('projects.form.clientDetails')}
            optional
            optionalLabel={t('common.optional')}
            hint={t('projects.subtitle')}
          >
            {({ id: fid }) => (
              <Textarea id={fid} rows={5} placeholder={t('projects.form.clientDetailsPlaceholder')} {...register('clientDetails')} />
            )}
          </Field>
        </div>

        {/*
          Identity files are uploaded on the project's own Identity tab, which
          posts them to the API. This form only owns the project record — a
          second uploader here would need a project id that doesn't exist yet.
        */}
        <aside className="flex h-fit flex-col gap-3 rounded-xl border border-border bg-surface p-4">
          <div className="flex items-center gap-2 text-sm font-medium text-ink">
            <Palette className="size-4 text-primary-text" />
            {t('projects.form.brandIdentity')}
          </div>
          <p className="text-xs leading-relaxed text-muted">{t('projects.form.brandIdentityHint')}</p>
          {editing ? (
            <Button variant="secondary" asChild>
              <Link to={`/projects/${id}/identity`} className="inline-flex items-center gap-2">
                {t('projects.form.identityOpen')}
                <ArrowRight className="size-4 rtl:rotate-180" />
              </Link>
            </Button>
          ) : (
            <p className="text-xs leading-relaxed text-faint">
              {t('projects.form.identityAfterCreate')}
            </p>
          )}
        </aside>

        <div className="flex items-center justify-end gap-3 border-t border-border pt-5 lg:col-span-2">
          <Button type="button" variant="ghost" onClick={() => navigate(-1)}>
            {t('common.cancel')}
          </Button>
          <Button type="submit" variant="primary" loading={isSubmitting}>
            {editing ? t('projects.form.save') : t('projects.form.create')}
          </Button>
        </div>
      </form>
    </Page>
  );
}
