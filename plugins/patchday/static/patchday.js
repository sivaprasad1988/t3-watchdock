// Gingco Patchday plugin: "Patchday" button on the project page (Plugins page setting: {"button": true}).
// The click is handed to the Patchday extension (its bridge script marks the page with data-patchday="1").
(() => {
  const {api, toast, ic} = window.watchdock;
  let opts = null;
  // own icon symbol (the core sprite no longer contains it)
  if (!document.getElementById("i-patchday")) document.body.insertAdjacentHTML("beforeend",
    '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><symbol id="i-patchday" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 2v3"/><path d="M16 2v3"/><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18"/><path d="m9 15 2 2 4-4"/></symbol></svg>');

  async function projectPage(p, view) {
    opts = opts || await api("/api/plugins/patchday/settings").catch(() => ({}));
    const actions = view.querySelector(".head .actions");
    if (!opts.button || !actions || view.dataset.project !== p.id || actions.querySelector(".patchday")) return;
    const b = document.createElement("button");
    b.type = "button";
    b.className = "btn sec icon patchday";
    b.innerHTML = ic("patchday");
    b.title = "Patchday: write the update history (production) into the Patchday protocol in OpenProject (Patchday extension)";
    b.setAttribute("aria-label", b.title);
    b.onclick = () => {
      if (document.documentElement.dataset.patchday !== "1")
        return toast("Patchday extension not found. Install it, save its options once (access to this address) and reload this page.", true);
      toast("Patchday: reading the site, then OpenProject opens…");
      window.postMessage({type: "patchday:run", project: p.id}, location.origin);
    };
    actions.prepend(b);
  }

  // result from the extension (via its bridge): show errors
  window.addEventListener("message", e => {
    if (e.source !== window || e.origin !== location.origin || e.data?.type !== "patchday:status") return;
    if (e.data.error) toast(e.data.error, true); else if (e.data.msg) toast(e.data.msg);
  });

  window.watchdock.register({projectPage});
})();
