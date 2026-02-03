const linksEl = document.getElementById("links");
const emptyStateEl = document.getElementById("empty-state");
const addDialog = document.getElementById("add-dialog");
const openDialogButton = document.getElementById("open-dialog");
const closeDialogButton = document.getElementById("close-dialog");
const form = document.getElementById("link-form");
const formStatus = document.getElementById("form-status");
const dialogTitle = document.getElementById("dialog-title");

const toDisplayName = (entry) => entry.name || entry.url;
const normalizeHotkey = (value) => {
  if (!value) {
    return null;
  }

  const trimmed = value.trim();
  if (!trimmed) {
    return null;
  }

  if (!/^[a-zA-Z]$/.test(trimmed)) {
    return null;
  }

  return trimmed;
};

const faviconForUrl = (url) => {
  try {
    const parsed = new URL(url);
    return `https://www.google.com/s2/favicons?domain=${parsed.hostname}&sz=64`;
  } catch {
    return "";
  }
};

const renderLinks = (items) => {
  linksEl.innerHTML = "";

  if (!items.length) {
    emptyStateEl.hidden = false;
    return;
  }

  emptyStateEl.hidden = true;

  items.forEach((item, index) => {
    const card = document.createElement("div");
    card.className = "link-card";
    card.tabIndex = 0;
    card.dataset.index = index.toString();

    const icon = document.createElement("button");
    icon.className = "link-card__icon";
    icon.type = "button";
    icon.addEventListener("click", (event) => {
      event.preventDefault();
      window.location.href = item.url;
    });
    const faviconUrl = faviconForUrl(item.url);
    if (faviconUrl) {
      const img = document.createElement("img");
      img.src = faviconUrl;
      img.alt = "";
      icon.appendChild(img);
    }

    const meta = document.createElement("div");
    meta.className = "link-card__meta";
    const row = document.createElement("div");
    row.className = "link-card__row";
    const name = document.createElement("p");
    name.className = "link-card__name";
    name.textContent = toDisplayName(item);

    const controls = document.createElement("div");
    controls.className = "link-card__controls";

    const hotkeyInput = document.createElement("input");
    hotkeyInput.className = "link-card__hotkey-input";
    hotkeyInput.type = "text";
    hotkeyInput.maxLength = 1;
    hotkeyInput.value = item.hotkey || "";
    hotkeyInput.placeholder = "a";
    hotkeyInput.addEventListener("input", (event) => {
      const value = normalizeHotkey(event.target.value);
      updateHotkey(index, value);
      hotkeyInput.value = value || "";
    });
    hotkeyInput.addEventListener("keydown", (event) => {
      event.stopPropagation();
    });

    const editButton = document.createElement("button");
    editButton.className = "link-card__edit";
    editButton.type = "button";
    editButton.textContent = "Edit";
    editButton.addEventListener("click", (event) => {
      event.preventDefault();
      openEditDialog(index, item);
    });

    const removeButton = document.createElement("button");
    removeButton.className = "link-card__remove";
    removeButton.type = "button";
    removeButton.textContent = "X";
    removeButton.addEventListener("click", (event) => {
      event.preventDefault();
      removeLink(index);
    });

    controls.append(hotkeyInput, editButton, removeButton);
    row.append(name, controls);

    meta.append(row);
    card.append(icon, meta);
    linksEl.appendChild(card);
  });
};

const normalizeUrl = (value) => {
  if (!value) {
    return "";
  }

  if (value.startsWith("http://") || value.startsWith("https://")) {
    return value;
  }

  return `https://${value}`;
};

const updateHotkey = (index, value) => {
  chrome.storage.local.get({ links: [] }, (data) => {
    const links = Array.isArray(data.links) ? data.links : [];
    if (index < 0 || index >= links.length) {
      return;
    }
    links[index].hotkey = value;
    chrome.storage.local.set({ links }, loadLinks);
  });
};

const removeLink = (index) => {
  chrome.storage.local.get({ links: [] }, (data) => {
    const links = Array.isArray(data.links) ? data.links : [];
    if (index < 0 || index >= links.length) {
      return;
    }
    links.splice(index, 1);
    chrome.storage.local.set({ links }, loadLinks);
  });
};

const openEditDialog = (index, item) => {
  dialogTitle.textContent = "Edit Link";
  form.elements.index.value = index.toString();
  form.elements.name.value = item.name || "";
  form.elements.url.value = item.url || "";
  form.elements.hotkey.value = item.hotkey || "";
  formStatus.textContent = "";
  addDialog.showModal();
  form.elements.url.focus();
};

const saveManualLink = (entry, indexValue) => {
  chrome.storage.local.get({ links: [] }, (data) => {
    const links = Array.isArray(data.links) ? data.links : [];
    if (typeof indexValue === "number" && !Number.isNaN(indexValue)) {
      links[indexValue] = entry;
    } else {
      links.push(entry);
    }
    chrome.storage.local.set({ links }, () => {
      loadLinks();
      addDialog.close();
      form.reset();
      formStatus.textContent = "";
    });
  });
};

const loadLinks = () => {
  chrome.storage.local.get({ links: [] }, (data) => {
    renderLinks(data.links || []);
  });
};

openDialogButton.addEventListener("click", () => {
  dialogTitle.textContent = "Add a Link";
  form.elements.index.value = "";
  addDialog.showModal();
  form.elements.name.value = "";
  form.elements.url.value = "";
  form.elements.hotkey.value = "";
  form.elements.url.focus();
});

closeDialogButton.addEventListener("click", () => {
  addDialog.close();
});

form.addEventListener("submit", (event) => {
  event.preventDefault();

  const name = form.elements.name.value.trim();
  const rawUrl = form.elements.url.value.trim();
  const url = normalizeUrl(rawUrl);
  const indexValue = form.elements.index.value
    ? Number(form.elements.index.value)
    : null;

  if (!url) {
    formStatus.textContent = "Enter a URL to save.";
    return;
  }

  let parsedUrl;
  try {
    parsedUrl = new URL(url);
  } catch {
    formStatus.textContent = "That URL does not look valid.";
    return;
  }

  saveManualLink(
    {
      name,
      url: parsedUrl.toString(),
      hotkey: normalizeHotkey(form.elements.hotkey.value),
      createdAt: Date.now()
    },
    indexValue
  );
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && addDialog.open) {
    addDialog.close();
    return;
  }

  const target = event.target;
  if (
    target instanceof HTMLElement &&
    (target.tagName === "INPUT" || target.tagName === "TEXTAREA")
  ) {
    return;
  }

  if (/^[a-zA-Z]$/.test(event.key) && !addDialog.open) {
    const key = event.key;
    chrome.storage.local.get({ links: [] }, (data) => {
      const links = Array.isArray(data.links) ? data.links : [];
      const match = links.find((link) => link.hotkey === key);
      if (match) {
        window.location.href = match.url;
      }
    });
    return;
  }

  if (event.key === "ArrowDown" || event.key === "j") {
    event.preventDefault();
    const focusable = Array.from(document.querySelectorAll(".link-card"));
    if (!focusable.length) {
      return;
    }

    const activeIndex = focusable.findIndex((el) => el === document.activeElement);
    const nextIndex = (activeIndex + 1 + focusable.length) % focusable.length;
    focusable[nextIndex].focus();
    return;
  }

  if (event.key === "ArrowUp" || event.key === "k") {
    event.preventDefault();
    const focusable = Array.from(document.querySelectorAll(".link-card"));
    if (!focusable.length) {
      return;
    }

    const activeIndex = focusable.findIndex((el) => el === document.activeElement);
    const nextIndex = (activeIndex - 1 + focusable.length) % focusable.length;
    focusable[nextIndex].focus();
  }
});

loadLinks();
