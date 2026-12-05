/** Shared empty, loading, and error state. Each state tells the user what to do next. */
export default function StatusView({ icon = 'fa-circle-info', title, body, action, loading = false, tone = 'default' }) {
  return (
    <div className="container-page flex min-h-[55vh] flex-col items-center justify-center py-16 text-center" role={loading ? 'status' : undefined}>
      <span className={`flex h-16 w-16 items-center justify-center rounded-full ${tone === 'error' ? 'bg-christmas/10 text-christmas' : 'bg-forest/10 text-forest'}`}>
        <i className={`fa-solid ${loading ? 'fa-spinner fa-spin' : icon} text-2xl`} aria-hidden="true" />
      </span>
      <h1 className="mt-6 text-2xl font-bold text-forest sm:text-3xl">{title}</h1>
      {body && <p className="mt-3 max-w-md text-ink/70">{body}</p>}
      {action && <div className="mt-8">{action}</div>}
    </div>
  );
}

