document.querySelectorAll("[data-draft]").forEach(draft => {
  const subject = draft.querySelector("[name=subject]");
  const body = draft.querySelector("[name=body]");
  const { to, cc } = draft.dataset;
  const enc = encodeURIComponent;
  const subjectLine = () => subject.value.replace(/\s+/g, " ").trim();
  const copies = {
    text: () => "Subject: " + subjectLine() + "\n\n" + body.value,
    to: () => to.split(",").concat(cc).join(", "),
  };
  draft.querySelector("[data-send]").addEventListener("click", e => {
    e.currentTarget.href = "mailto:" + to + "?cc=" + enc(cc) + "&subject=" + enc(subjectLine()) + "&body=" + enc(body.value);
  });
  draft.querySelectorAll("[data-copy]").forEach(b => b.addEventListener("click", async () => {
    const label = b.dataset.label || (b.dataset.label = b.textContent);
    b.textContent = await window.copyText(copies[b.dataset.copy]()) ? "Copied!" : "Couldn't copy. Select the text above";
    setTimeout(() => { b.textContent = label; }, 2500);
  }));
});
