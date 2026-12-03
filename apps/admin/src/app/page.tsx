export default function HomePage() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center p-8">
      <div className="w-full max-w-md rounded-2xl border border-accent/30 bg-surface p-8 shadow-sm text-center">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-primary text-white font-bold text-lg">
          VP
        </div>
        <h1 className="text-2xl font-bold text-foreground">VRCELL POINT</h1>
        <p className="mt-2 text-sm text-foreground/70">
          Mobile Spare Parts E-Commerce Platform (B2C + B2B)
        </p>
        <div className="mt-6 rounded-lg bg-background px-4 py-3 text-xs text-foreground/80">
          Admin Panel &amp; Backend API Initialized
        </div>
      </div>
    </main>
  );
}
