document.querySelectorAll("[data-draft]").forEach(draft => {
  const subject = draft.querySelector("[name=subject]");
  const body = draft.querySelector("[name=body]");
  const { to, cc } = draft.dataset;
  const enc = encodeURIComponent;
  const copies = {
    text: () => "Subject: " + subject.value + "\n\n" + body.value,
    to: () => to.split(",").concat(cc).join(", "),
  };
  draft.querySelector("[data-send]").addEventListener("click", e => {
    e.currentTarget.href = "mailto:" + to + "?cc=" + enc(cc) + "&subject=" + enc(subject.value) + "&body=" + enc(body.value);
  });
  draft.querySelectorAll("[data-copy]").forEach(b => b.addEventListener("click", async () => {
    await navigator.clipboard.writeText(copies[b.dataset.copy]());
    const label = b.textContent;
    b.textContent = "Copied!";
    setTimeout(() => { b.textContent = label; }, 1800);
  }));
});
