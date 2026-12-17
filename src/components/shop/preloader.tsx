// Opening animation, shown on each full page load. CSS only (see globals.css), so it is on screen
// from the first paint and still goes away if JavaScript fails. It is timed, not a real load meter.

export function Preloader() {
  return (
    <div role="status" aria-label="Loading" className="preloader print:hidden">
      {/* eslint-disable-next-line @next/next/no-img-element -- the logo file as it is, needed on first paint */}
      <img src="/logos/logo.png" alt="" className="preloader-logo" />
      <span aria-hidden="true" className="preloader-line" />
    </div>
  );
}
