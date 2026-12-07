export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <main className="flex-1 flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <div className="mx-auto mb-4 h-14 w-14 rounded-[16px] bg-accent text-white grid place-items-center text-2xl shadow-lg">🔧</div>
          <h1 className="text-2xl sm:text-3xl font-semibold">My Garage</h1>
          <p className="text-muted mt-1">Gestión de tu taller</p>
        </div>
        <div className="card p-6">{children}</div>
      </div>
    </main>
  );
}
