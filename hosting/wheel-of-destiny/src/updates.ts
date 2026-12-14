export async function watchUpdates() {
  const workers = navigator.serviceWorker;
  let notice: HTMLDialogElement | undefined;
  function maintenance(show: boolean) {
    if (!show) {
      notice?.remove();
      notice = undefined;
      return;
    }
    if (notice?.open) return;
    notice = document.createElement("dialog");
    notice.setAttribute("aria-labelledby", "update-heading");
    notice.innerHTML = '<h2 id="update-heading">Maintenance in progress</h2><p>A game update is installing. This page will refresh automatically and reopen your saved character.</p>';
    notice.addEventListener("cancel", (event) => event.preventDefault());
    document.body.append(notice);
    notice.showModal();
  }
  workers.addEventListener("message", ({ data }) => {
    if (data === "destiny:updating") maintenance(true);
    if (data === "destiny:update-failed") maintenance(false);
    if (data === "destiny:ready" && notice?.open) location.reload();
  });
  const registration = await workers.register("./sw.js", { updateViaCache: "none" });
  function check() {
    if (navigator.onLine && registration.active && !registration.installing)
      void registration.update().catch(() => { /* Retry when connectivity returns. */ });
  }
  check();
  setInterval(check, 60_000);
  window.addEventListener("online", check);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) check();
  });
}
