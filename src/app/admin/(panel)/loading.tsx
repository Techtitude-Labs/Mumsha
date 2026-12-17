export default function Loading() {
  return (
    <div role="status" aria-label="Loading" className="animate-pulse space-y-4">
      <div className="h-8 w-48 bg-neutral-200" />
      <div className="h-24 border bg-white" />
      <div className="h-64 border bg-white" />
    </div>
  );
}
