type WorkspaceWindowBreadcrumbProps = {
  windowTitle: string;
};

export function WorkspaceWindowBreadcrumb({ windowTitle }: WorkspaceWindowBreadcrumbProps) {
  return (
    <div className="border-line text-quiet flex min-h-10 items-center gap-2 border-b px-5 font-mono text-[0.625rem] tracking-[0.04em] sm:px-8">
      <span translate="no">PARRDUS-SOLUTIONS</span>
      <span aria-hidden="true">›</span>
      <span>{windowTitle}</span>
    </div>
  );
}
