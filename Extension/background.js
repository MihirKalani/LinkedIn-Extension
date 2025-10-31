let state = {
  isRunning: false,
  urls: [],
  currentIndex: 0,
  visitDuration: 3,
  visitDelay: 3,
  timeoutId: null,
};

// --- State Management ---

const saveState = () => {
  chrome.storage.local.set({
    isRunning: state.isRunning,
    urls: state.urls,
    currentIndex: state.currentIndex,
    totalUrls: state.urls.length,
  });
};

const clearState = () => {
  chrome.storage.local.remove([
    "isRunning",
    "urls",
    "currentIndex",
    "totalUrls",
  ]);
};

// --- Core Visiting Logic ---

const visitNextUrl = () => {
  if (!state.isRunning || state.currentIndex >= state.urls.length) {
    finishVisiting();
    return;
  }

  // Notify popup of progress and save our state
  chrome.runtime
    .sendMessage({
      type: "update_progress",
      data: { currentIndex: state.currentIndex, total: state.urls.length },
    })
    .catch(() => {});
  saveState();

  const url = state.urls[state.currentIndex];
  let currentTabId = null;

  // 1. Create a new tab for the URL
  chrome.tabs
    .create({ url: url, active: true })
    .then((tab) => {
      currentTabId = tab.id;
      // 2. Wait for the specified visit duration
      return new Promise((resolve) => {
        state.timeoutId = setTimeout(resolve, state.visitDuration * 1000);
      });
    })
    .then(() => {
      // 3. Close the tab
      if (currentTabId) {
        chrome.tabs.remove(currentTabId).catch(() => {});
      }
      // 4. Wait for the delay between visits
      return new Promise((resolve) => {
        state.timeoutId = setTimeout(resolve, state.visitDelay * 1000);
      });
    })
    .then(() => {
      // 5. Move to the next URL
      state.currentIndex++;
      visitNextUrl();
    })
    .catch((error) => {
      console.error(`Error during visit to ${url}:`, error);
      // An error occurred, maybe the tab was closed manually.
      // Let's just move to the next one after a delay.
      if (currentTabId) {
        chrome.tabs.remove(currentTabId).catch(() => {});
      }
      state.timeoutId = setTimeout(() => {
        state.currentIndex++;
        visitNextUrl();
      }, state.visitDelay * 1000);
    });
};

// --- Control Functions ---

const startVisiting = (data) => {
  if (state.isRunning) return;

  state.urls = data.urls;
  state.visitDuration = data.visitDuration;
  state.visitDelay = data.visitDelay;
  state.currentIndex = 0;
  state.isRunning = true;

  console.log(`Starting to visit ${state.urls.length} URLs.`);
  visitNextUrl();
};

const stopVisiting = () => {
  if (!state.isRunning) return;

  state.isRunning = false;
  if (state.timeoutId) {
    clearTimeout(state.timeoutId);
    state.timeoutId = null;
  }
  clearState();
  console.log("Visiting stopped.");
};

const finishVisiting = () => {
  if (!state.isRunning && !state.urls.length) return;

  console.log("Finished visiting all URLs.");
  chrome.runtime.sendMessage({ type: "visit_complete" }).catch(() => {});

  state.isRunning = false;
  state.urls = [];
  state.currentIndex = 0;
  clearState();
};

// --- Event Listeners ---

chrome.runtime.onMessage.addListener((message) => {
  switch (message.type) {
    case "start":
      startVisiting(message.data);
      break;
    case "stop":
      stopVisiting();
      break;
  }
  return true;
});

// Handle user closing the tab manually
chrome.tabs.onRemoved.addListener((tabId) => {
  if (state.isRunning && tabId === state.currentTabId) {
    console.log("Visited tab was closed manually.");
    state.currentTabId = null; // Reset tab ID

    // Stop the timeout for the current visit and immediately schedule the next one
    if (state.timeoutId) {
      clearTimeout(state.timeoutId);
    }

    state.currentIndex++;
    state.timeoutId = setTimeout(visitNextUrl, state.visitDelay * 1000);
  }
});
