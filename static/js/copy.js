window.copyText = async text => {
  const legacy = () => {
    const area = Object.assign(document.createElement("textarea"), { value: text, readOnly: true });
    area.style.cssText = "position:fixed;top:0;left:0;opacity:0;font-size:16px";
    document.body.append(area);
    area.select();
    area.setSelectionRange(0, text.length);
    const ok = document.execCommand("copy");
    area.remove();
    return ok;
  };
  if (!navigator.clipboard) return legacy();
  return navigator.clipboard.writeText(text).then(() => true, legacy);
};
