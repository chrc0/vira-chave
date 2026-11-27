"use client";

import { useState } from "react";
import {
  Check,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  FlaskConical,
  FolderKanban,
  Link2,
  Pencil,
  Plus,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import {
  Alert,
  Badge,
  Button,
  ButtonLink,
  Card,
  EmptyState,
  FormField,
  Input,
  Textarea,
} from "@/components/ui";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { FileUploadField } from "@/components/ui/FileUploadField";
import { Switch } from "@/components/ui/Switch";

export interface PortfolioEvidenceItem {
  id: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
}

export interface PortfolioProjectItem {
  id: string;
  challengeId: string | null;
  challengeTitle: string | null;
  title: string;
  summary: string;
  reflection: string;
  externalUrl: string | null;
  isIncludedInShare: boolean;
  createdAt: string;
  updatedAt: string;
  evidenceFiles: PortfolioEvidenceItem[];
}

export interface InitialShareState {
  hasActiveLink: boolean;
  createdAt: string | null;
  includeReadiness: boolean;
}

interface PortfolioManagerClientProps {
  initialProjects: PortfolioProjectItem[];
  initialShareState: InitialShareState;
}

function formatFileSize(sizeBytes: number): string {
  if (sizeBytes < 1024) return `${sizeBytes} B`;
  if (sizeBytes < 1024 * 1024) return `${(sizeBytes / 1024).toFixed(1)} KB`;
  return `${(sizeBytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function PortfolioManagerClient({
  initialProjects,
  initialShareState,
}: PortfolioManagerClientProps) {
  const [projects, setProjects] = useState<PortfolioProjectItem[]>(initialProjects);
  const [hasActiveLink, setHasActiveLink] = useState(
    initialShareState.hasActiveLink,
  );
  const [shareCreatedAt, setShareCreatedAt] = useState<string | null>(
    initialShareState.createdAt,
  );
  const [generatedToken, setGeneratedToken] = useState<string | null>(null);
  const [includeReadiness, setIncludeReadiness] = useState(
    initialShareState.includeReadiness,
  );
  const [readinessBusy, setReadinessBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [shareBusy, setShareBusy] = useState(false);
  const [shareError, setShareError] = useState<string | null>(null);

  // Novo projeto
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [title, setTitle] = useState("");
  const [summary, setSummary] = useState("");
  const [reflection, setReflection] = useState("");
  const [externalUrl, setExternalUrl] = useState("");
  const [isIncludedInShare, setIsIncludedInShare] = useState(true);
  const [file, setFile] = useState<File | null>(null);
  const [createBusy, setCreateBusy] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  // Edição inline
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editSummary, setEditSummary] = useState("");
  const [editReflection, setEditReflection] = useState("");
  const [editExternalUrl, setEditExternalUrl] = useState("");
  const [editBusy, setEditBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  // Confirmação de exclusão e ações no link compartilhável
  const [deleteTarget, setDeleteTarget] = useState<PortfolioProjectItem | null>(
    null,
  );
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [confirmShareAction, setConfirmShareAction] = useState<
    "revoke" | "regenerate" | null
  >(null);

  const shareUrl =
    generatedToken && typeof window !== "undefined"
      ? `${window.location.origin}/p/${generatedToken}`
      : generatedToken
        ? `/p/${generatedToken}`
        : null;

  const sharedCount = projects.filter((p) => p.isIncludedInShare).length;

  async function handleGenerateShareLink() {
    setShareBusy(true);
    setShareError(null);
    setCopied(false);

    try {
      const response = await fetch("/api/portfolio/share", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ includeReadiness }),
      });
      const data = await response.json();
      if (!response.ok) {
        setShareError(data.error || "Não foi possível gerar o link.");
        return;
      }
      setGeneratedToken(data.rawToken);
      setHasActiveLink(true);
      setShareCreatedAt(data.createdAt);
      setIncludeReadiness(Boolean(data.includeReadiness));
    } catch {
      setShareError("Erro de conexão ao gerar o link de compartilhamento.");
    } finally {
      setShareBusy(false);
    }
  }

  async function handleToggleIncludeReadiness(nextChecked: boolean) {
    setShareError(null);

    if (!hasActiveLink) {
      setIncludeReadiness(nextChecked);
      return;
    }

    const previousValue = includeReadiness;
    setIncludeReadiness(nextChecked);
    setReadinessBusy(true);

    try {
      const response = await fetch("/api/portfolio/share", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ includeReadiness: nextChecked }),
      });
      const data = await response.json();
      if (!response.ok) {
        setIncludeReadiness(previousValue);
        setShareError(
          data.error ||
            "Não foi possível atualizar a exibição do Cartão de Prontidão.",
        );
        return;
      }
      setIncludeReadiness(Boolean(data.includeReadiness));
    } catch {
      setIncludeReadiness(previousValue);
      setShareError("Erro de conexão ao atualizar preferência de prontidão.");
    } finally {
      setReadinessBusy(false);
    }
  }

  async function handleRevokeShareLink() {
    setShareBusy(true);
    setShareError(null);
    setCopied(false);

    try {
      const response = await fetch("/api/portfolio/share", {
        method: "DELETE",
      });
      const data = await response.json();
      if (!response.ok) {
        setShareError(data.error || "Não foi possível revogar o link.");
        return;
      }
      setGeneratedToken(null);
      setHasActiveLink(false);
      setShareCreatedAt(null);
      setIncludeReadiness(false);
    } catch {
      setShareError("Erro de conexão ao revogar o link.");
    } finally {
      setShareBusy(false);
    }
  }

  async function handleCopyLink() {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setShareError("Não foi possível copiar automaticamente. Selecione e copie o link.");
    }
  }

  async function handleCreateProject(event: React.FormEvent) {
    event.preventDefault();
    setCreateBusy(true);
    setCreateError(null);

    try {
      const formData = new FormData();
      formData.append("title", title);
      formData.append("summary", summary);
      formData.append("reflection", reflection);
      formData.append("externalUrl", externalUrl);
      formData.append("isIncludedInShare", String(isIncludedInShare));
      if (file) {
        formData.append("file", file);
      }

      const response = await fetch("/api/portfolio/projects", {
        method: "POST",
        body: formData,
      });
      const data = await response.json();
      if (!response.ok) {
        setCreateError(data.error || "Não foi possível criar o projeto.");
        return;
      }

      setProjects((prev) => [data.project, ...prev]);
      setTitle("");
      setSummary("");
      setReflection("");
      setExternalUrl("");
      setIsIncludedInShare(true);
      setFile(null);
      setShowCreateForm(false);
    } catch {
      setCreateError("Erro de conexão ao criar projeto.");
    } finally {
      setCreateBusy(false);
    }
  }

  async function handleToggleShare(project: PortfolioProjectItem) {
    setActionError(null);
    const nextValue = !project.isIncludedInShare;

    try {
      const response = await fetch(`/api/portfolio/projects/${project.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isIncludedInShare: nextValue }),
      });
      const data = await response.json();
      if (!response.ok) {
        setActionError(data.error || "Não foi possível atualizar visibilidade.");
        return;
      }
      setProjects((prev) =>
        prev.map((item) => (item.id === project.id ? data.project : item)),
      );
    } catch {
      setActionError("Erro de conexão ao atualizar projeto.");
    }
  }

  function startEditing(project: PortfolioProjectItem) {
    setEditingId(project.id);
    setEditTitle(project.title);
    setEditSummary(project.summary);
    setEditReflection(project.reflection);
    setEditExternalUrl(project.externalUrl ?? "");
    setActionError(null);
  }

  async function handleSaveEdit(projectId: string) {
    setEditBusy(true);
    setActionError(null);

    try {
      const response = await fetch(`/api/portfolio/projects/${projectId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: editTitle,
          summary: editSummary,
          reflection: editReflection,
          externalUrl: editExternalUrl,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        setActionError(data.error || "Não foi possível salvar as alterações.");
        return;
      }
      setProjects((prev) =>
        prev.map((item) => (item.id === projectId ? data.project : item)),
      );
      setEditingId(null);
    } catch {
      setActionError("Erro de conexão ao salvar alterações.");
    } finally {
      setEditBusy(false);
    }
  }

  async function handleConfirmDeleteProject() {
    if (!deleteTarget) return;

    setDeleteBusy(true);
    setActionError(null);
    try {
      const response = await fetch(`/api/portfolio/projects/${deleteTarget.id}`, {
        method: "DELETE",
      });
      const data = await response.json();
      if (!response.ok) {
        setActionError(data.error || "Não foi possível excluir o projeto.");
        return;
      }
      setProjects((prev) => prev.filter((item) => item.id !== deleteTarget.id));
      setDeleteTarget(null);
    } catch {
      setActionError("Erro de conexão ao excluir o projeto.");
    } finally {
      setDeleteBusy(false);
    }
  }

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* Controle compacto do link compartilhável */}
      <Card as="section" padding="sm" className="space-y-3.5 p-4 sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge
                variant="success"
                icon={<ShieldCheck className="h-3.5 w-3.5" />}
              >
                Privado por padrão
              </Badge>
              {hasActiveLink ? (
                <Badge variant="brand" dot>
                  Link ativo
                  {shareCreatedAt
                    ? ` · ${new Date(shareCreatedAt).toLocaleDateString("pt-BR")}`
                    : ""}
                </Badge>
              ) : null}
            </div>
            <p className="text-xs text-[var(--ink-secondary)] sm:text-sm">
              {sharedCount} de {projects.length}{" "}
              {projects.length === 1 ? "projeto visível" : "projetos visíveis"}{" "}
              no link · Seus dados pessoais nunca aparecem.
            </p>
          </div>

          {(projects.length > 0 || hasActiveLink) && (
            <div
              className={
                hasActiveLink
                  ? "grid grid-cols-2 gap-2 sm:flex sm:shrink-0 sm:items-center"
                  : "flex shrink-0 items-center"
              }
            >
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="w-full sm:w-auto"
                onClick={() => {
                  if (hasActiveLink) {
                    setConfirmShareAction("regenerate");
                  } else {
                    void handleGenerateShareLink();
                  }
                }}
                loading={shareBusy}
                disabled={readinessBusy}
                leftIcon={<Link2 className="h-4 w-4" aria-hidden="true" />}
              >
                {hasActiveLink
                  ? "Gerar novo link"
                  : "Gerar link compartilhável"}
              </Button>

              {hasActiveLink && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="w-full border-[var(--status-danger-border)] text-[var(--status-danger-ink)] hover:bg-[var(--status-danger-bg)] sm:w-auto"
                  onClick={() => setConfirmShareAction("revoke")}
                  disabled={shareBusy || readinessBusy}
                  leftIcon={<Trash2 className="h-4 w-4" aria-hidden="true" />}
                >
                  Revogar
                </Button>
              )}
            </div>
          )}
        </div>

        {(projects.length > 0 || hasActiveLink) && (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)]/70 px-3 py-2.5">
            <div className="min-w-0 space-y-0.5">
              <label
                htmlFor="share-include-readiness"
                className="block cursor-pointer text-xs font-semibold text-[var(--ink-primary)] sm:text-sm"
              >
                Exibir Cartão de Prontidão no link compartilhado
              </label>
              <p className="text-[11px] leading-snug text-[var(--ink-muted)] sm:text-xs">
                Inclui áreas de destaque, cursos e desafios concluídos (sem
                dados pessoais).
              </p>
            </div>
            <Switch
              id="share-include-readiness"
              checked={includeReadiness}
              onCheckedChange={handleToggleIncludeReadiness}
              disabled={shareBusy || readinessBusy}
              label="Exibir Cartão de Prontidão no link compartilhado"
            />
          </div>
        )}

        {shareError && <Alert variant="danger">{shareError}</Alert>}

        {shareUrl ? (
          <div className="flex flex-col gap-2 rounded-xl border border-[var(--brand-primary-border)] bg-[var(--brand-primary-soft)]/70 p-3 sm:flex-row sm:items-center sm:justify-between">
            <code className="break-all font-mono text-xs font-medium text-[var(--ink-primary)] sm:text-sm">
              {shareUrl}
            </code>
            <div className="grid grid-cols-2 gap-2 sm:flex sm:shrink-0 sm:items-center">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleCopyLink}
                leftIcon={
                  copied ? (
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  )
                }
              >
                {copied ? "Copiado" : "Copiar"}
              </Button>
              <a
                href={shareUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center justify-center gap-1 rounded-lg bg-[var(--brand-primary)] px-3 py-1.5 text-sm font-medium text-white transition-colors hover:bg-[var(--brand-primary-hover)] sm:min-h-9"
              >
                <span>Abrir</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </div>
          </div>
        ) : hasActiveLink ? (
          <p className="text-xs text-[var(--ink-muted)]">
            Para copiar o endereço novamente, toque em{" "}
            <strong className="font-medium text-[var(--ink-secondary)]">
              Gerar novo link
            </strong>{" "}
            (o link anterior será revogado).
          </p>
        ) : null}
      </Card>

      {/* Cabeçalho da seção de projetos com ação primária dedicada */}
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-display text-base font-bold text-[var(--ink-primary)] sm:text-lg">
          Seus projetos{" "}
          <span className="font-mono text-xs font-normal text-[var(--ink-muted)] sm:text-sm">
            ({projects.length})
          </span>
        </h2>

        <Button
          type="button"
          size="sm"
          variant={showCreateForm ? "outline" : "primary"}
          aria-expanded={showCreateForm}
          onClick={() => setShowCreateForm((prev) => !prev)}
          leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}
        >
          {showCreateForm ? "Cancelar" : "Novo projeto"}
        </Button>
      </div>

      {/* Formulário de Criação */}
      {showCreateForm && (
        <Card as="div">
          <form onSubmit={handleCreateProject} className="space-y-4">
            <h3 className="font-display text-base font-semibold text-[var(--ink-primary)]">
              Adicionar projeto ao portfólio
            </h3>

            {createError && <Alert variant="danger">{createError}</Alert>}

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                id="new-project-title"
                label="Título do projeto"
                required
              >
                <Input
                  type="text"
                  required
                  minLength={2}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ex.: App de coleta seletiva no bairro"
                />
              </FormField>

              <FormField
                id="new-project-url"
                label="Link externo (opcional)"
              >
                <Input
                  type="url"
                  value={externalUrl}
                  onChange={(e) => setExternalUrl(e.target.value)}
                  placeholder="https://..."
                />
              </FormField>
            </div>

            <FormField
              id="new-project-summary"
              label="Resumo curto (opcional)"
            >
              <Input
                type="text"
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                placeholder="Se deixar em branco, será gerado a partir da reflexão."
              />
            </FormField>

            <FormField
              id="new-project-reflection"
              label="O que você construiu e aprendeu?"
              required
            >
              <Textarea
                required
                minLength={10}
                rows={3}
                value={reflection}
                onChange={(e) => setReflection(e.target.value)}
                placeholder="Conte o problema que resolveu, como testou sua ideia e o que aprendeu."
              />
            </FormField>

            <FileUploadField
              id="new-project-file"
              label="Evidência (opcional)"
              hint="PDF, PNG ou JPG até 5 MB."
              accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg"
              file={file}
              onFileChange={setFile}
            />

            <label className="flex min-h-11 cursor-pointer items-center gap-2.5 text-sm text-[var(--ink-secondary)]">
              <input
                type="checkbox"
                checked={isIncludedInShare}
                onChange={(e) => setIsIncludedInShare(e.target.checked)}
                className="h-4 w-4 rounded border-[var(--border-strong)] accent-[var(--brand-primary)]"
              />
              <span>
                Incluir este projeto quando eu gerar um link compartilhável
              </span>
            </label>

            <div className="flex justify-end gap-2">
              <Button type="submit" variant="primary" loading={createBusy}>
                {createBusy ? "Salvando..." : "Salvar projeto"}
              </Button>
            </div>
          </form>
        </Card>
      )}

      {actionError && <Alert variant="danger">{actionError}</Alert>}

      {/* Lista de Projetos */}
      {projects.length === 0 ? (
        <EmptyState
          icon={<FolderKanban className="h-5 w-5" />}
          title="Você ainda não tem projetos no portfólio."
          description="Crie um projeto acima ou complete um desafio na etapa Experimentar."
          action={
            <ButtonLink href="/app/experimentar" variant="outline" size="sm">
              Explorar desafios
            </ButtonLink>
          }
        />
      ) : (
        <div className="space-y-4">
          {projects.map((project) => {
            const isEditing = editingId === project.id;

            return (
              <Card key={project.id} as="article" padding="sm" className="p-5">
                {isEditing ? (
                  <form
                    onSubmit={(event) => {
                      event.preventDefault();
                      void handleSaveEdit(project.id);
                    }}
                    className="space-y-4"
                  >
                    <FormField
                      id={`edit-project-title-${project.id}`}
                      label="Título do projeto"
                      required
                    >
                      <Input
                        type="text"
                        required
                        minLength={2}
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        placeholder="Título"
                      />
                    </FormField>

                    <FormField
                      id={`edit-project-summary-${project.id}`}
                      label="Resumo curto (opcional)"
                    >
                      <Input
                        type="text"
                        value={editSummary}
                        onChange={(e) => setEditSummary(e.target.value)}
                        placeholder="Resumo"
                      />
                    </FormField>

                    <FormField
                      id={`edit-project-reflection-${project.id}`}
                      label="O que você construiu e aprendeu?"
                      required
                    >
                      <Textarea
                        rows={3}
                        required
                        minLength={10}
                        value={editReflection}
                        onChange={(e) => setEditReflection(e.target.value)}
                        placeholder="Reflexão"
                      />
                    </FormField>

                    <FormField
                      id={`edit-project-url-${project.id}`}
                      label="Link externo (opcional)"
                    >
                      <Input
                        type="url"
                        value={editExternalUrl}
                        onChange={(e) => setEditExternalUrl(e.target.value)}
                        placeholder="https://..."
                      />
                    </FormField>

                    <div className="flex justify-end gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setEditingId(null)}
                      >
                        Cancelar
                      </Button>
                      <Button
                        type="submit"
                        variant="primary"
                        size="sm"
                        loading={editBusy}
                      >
                        {editBusy ? "Salvando..." : "Salvar"}
                      </Button>
                    </div>
                  </form>
                ) : (
                  <>
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-display text-base font-semibold leading-snug text-[var(--ink-primary)]">
                          {project.title}
                        </h3>
                        {project.challengeTitle && (
                          <Badge
                            variant="experiment"
                            icon={<FlaskConical className="h-3.5 w-3.5" />}
                          >
                            {project.challengeTitle}
                          </Badge>
                        )}
                      </div>
                      {project.summary &&
                      project.summary.trim() !== project.reflection.trim() ? (
                        <p className="text-sm font-medium text-[var(--ink-primary)]/85">
                          {project.summary}
                        </p>
                      ) : null}
                    </div>

                    <p className="mt-2.5 whitespace-pre-line text-sm leading-relaxed text-[var(--ink-secondary)]">
                      {project.reflection}
                    </p>

                    {(project.externalUrl || project.evidenceFiles.length > 0) && (
                      <div className="mt-3 flex flex-wrap items-center gap-2.5">
                        {project.externalUrl && (
                          <a
                            href={project.externalUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)]/40 px-2.5 py-1 text-xs font-semibold text-[var(--brand-primary)] hover:underline"
                          >
                            <ExternalLink
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                            <span>Link externo</span>
                          </a>
                        )}

                        {project.evidenceFiles.map((evidence) => (
                          <a
                            key={evidence.id}
                            href={`/api/files/${evidence.id}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)]/60 px-2.5 py-1 text-xs font-medium text-[var(--ink-secondary)] transition-colors hover:bg-[var(--bg-surface-subtle)]"
                          >
                            <FileText
                              className="h-3.5 w-3.5 shrink-0 text-[var(--brand-primary)]"
                              aria-hidden="true"
                            />
                            <span className="truncate max-w-[220px] sm:max-w-none">
                              {evidence.originalName} (
                              {formatFileSize(evidence.sizeBytes)})
                            </span>
                          </a>
                        ))}
                      </div>
                    )}

                    <div className="mt-3.5 flex items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-3">
                      <button
                        type="button"
                        aria-pressed={project.isIncludedInShare}
                        onClick={() => handleToggleShare(project)}
                        className={`inline-flex min-h-10 sm:min-h-9 cursor-pointer items-center gap-1.5 rounded-full border-[1.5px] px-3 py-1 text-xs font-semibold transition-colors ${
                          project.isIncludedInShare
                            ? "border-[color-mix(in_srgb,var(--status-success-ink)_26%,var(--status-success-border))] bg-[var(--status-success-bg)] text-[var(--status-success-ink)] hover:opacity-90"
                            : "border-[color-mix(in_srgb,var(--ink-muted)_20%,var(--border-subtle))] bg-[var(--bg-surface-subtle)] text-[var(--ink-secondary)] hover:bg-[var(--border-subtle)]/60"
                        }`}
                      >
                        {project.isIncludedInShare ? (
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                          <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        <span>
                          {project.isIncludedInShare
                            ? "No link compartilhado"
                            : "Apenas privado"}
                        </span>
                      </button>

                      <div className="flex shrink-0 items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => startEditing(project)}
                          aria-label={`Editar ${project.title}`}
                          className="inline-flex min-h-10 min-w-10 sm:min-h-9 sm:min-w-9 cursor-pointer items-center justify-center rounded-lg border border-[var(--border-subtle)] text-[var(--ink-secondary)] transition-colors hover:bg-[var(--bg-surface-subtle)] hover:text-[var(--ink-primary)]"
                        >
                          <Pencil className="h-4 w-4" aria-hidden="true" />
                        </button>

                        <button
                          type="button"
                          onClick={() => setDeleteTarget(project)}
                          aria-label={`Excluir ${project.title}`}
                          className="inline-flex min-h-10 min-w-10 sm:min-h-9 sm:min-w-9 cursor-pointer items-center justify-center rounded-lg border border-[var(--status-danger-border)] text-[var(--status-danger-ink)] transition-colors hover:bg-[var(--status-danger-bg)]"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  </>
                )}
              </Card>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Excluir projeto?"
        description={
          deleteTarget
            ? `Tem certeza que deseja excluir "${deleteTarget.title}" e seus arquivos anexados? Esta ação não pode ser desfeita.`
            : undefined
        }
        confirmLabel="Excluir projeto"
        cancelLabel="Cancelar"
        variant="danger"
        loading={deleteBusy}
        onConfirm={handleConfirmDeleteProject}
        onCancel={() => {
          if (!deleteBusy) setDeleteTarget(null);
        }}
      />

      <ConfirmDialog
        open={confirmShareAction !== null}
        title={
          confirmShareAction === "revoke"
            ? "Revogar link compartilhável?"
            : "Gerar novo link compartilhável?"
        }
        description={
          confirmShareAction === "revoke"
            ? "Quem tiver o endereço atual deixará de conseguir abrir seu portfólio imediatamente."
            : "O link anterior será desativado e substituído por um novo endereço. Quem recebeu o link antigo precisará do novo."
        }
        confirmLabel={
          confirmShareAction === "revoke" ? "Revogar link" : "Gerar novo link"
        }
        cancelLabel="Cancelar"
        variant={confirmShareAction === "revoke" ? "danger" : "default"}
        loading={shareBusy}
        onConfirm={async () => {
          const action = confirmShareAction;
          setConfirmShareAction(null);
          if (action === "revoke") {
            await handleRevokeShareLink();
          } else if (action === "regenerate") {
            await handleGenerateShareLink();
          }
        }}
        onCancel={() => {
          if (!shareBusy) setConfirmShareAction(null);
        }}
      />
    </div>
  );
}
