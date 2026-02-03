(() => {
  if (window.__ffQuickLinksInjected) {
    return;
  }

  window.__ffQuickLinksInjected = true;

  const ensureToast = () => {
    let toast = document.getElementById("ff-quicklinks-toast");
    if (!toast) {
      toast = document.createElement("div");
      toast.id = "ff-quicklinks-toast";
      toast.style.position = "fixed";
      toast.style.top = "20px";
      toast.style.right = "20px";
      toast.style.padding = "10px 14px";
      toast.style.background = "#1f1a18";
      toast.style.color = "#fffaf4";
      toast.style.borderRadius = "999px";
      toast.style.fontFamily = "system-ui, sans-serif";
      toast.style.fontSize = "13px";
      toast.style.boxShadow = "0 12px 24px rgba(0, 0, 0, 0.25)";
      toast.style.zIndex = "2147483647";
      toast.style.opacity = "0";
      toast.style.transition = "opacity 180ms ease";
      toast.textContent = "Link saved";
      document.body.appendChild(toast);
    }
    return toast;
  };

  const showToast = () => {
    const toast = ensureToast();
    toast.style.opacity = "1";
    clearTimeout(toast.__ffTimeout);
    toast.__ffTimeout = setTimeout(() => {
      toast.style.opacity = "0";
    }, 1400);
  };

  chrome.runtime.onMessage.addListener((message) => {
    if (message?.type === "LINK_SAVED") {
      showToast();
    }
  });
})();
