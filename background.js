const CUSTOM_PAGE_URL = chrome.runtime.getURL("pages/custom.html");
const notifyTab = (tabId) => {
  if (!tabId) {
    return;
  }

  chrome.tabs.sendMessage(tabId, { type: "LINK_SAVED" }, () => {
    if (chrome.runtime.lastError) {
      return;
    }
  });
};

const saveCurrentTab = () => {
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    const tab = tabs?.[0];

    if (!tab?.url || tab.url.startsWith("about:")) {
      return;
    }

    chrome.storage.local.get({ links: [] }, (data) => {
      const links = Array.isArray(data.links) ? data.links : [];
      links.push({
        name: tab.title || "",
        url: tab.url,
        hotkey: null,
        createdAt: Date.now()
      });
      chrome.storage.local.set({ links }, () => {
        notifyTab(tab.id);
      });
    });
  });
};

const openCustomPage = () => {
  chrome.tabs.query({ url: CUSTOM_PAGE_URL }, (tabs) => {
    const existingTab = tabs?.[0];

    if (existingTab?.id) {
      chrome.tabs.update(existingTab.id, { active: true });
      return;
    }

    chrome.tabs.create({ url: CUSTOM_PAGE_URL });
  });
};

chrome.commands.onCommand.addListener((command) => {
  if (command === "open-custom-page") {
    openCustomPage();
    return;
  }

  if (command === "add-custom-link") {
    saveCurrentTab();
  }
});
