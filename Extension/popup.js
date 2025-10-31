document.addEventListener("DOMContentLoaded", () => {
  // Helper function to show status messages
  const showStatus = (message, type = "info") => {
    const statusEl = document.getElementById("status");
    statusEl.textContent = message;
    statusEl.className = `status ${type}`;
    statusEl.style.display = "block";
  };

  // --- DOM Elements ---
  const fileInput = document.getElementById("fileInput");
  const startBtn = document.getElementById("startBtn");
  const stopBtn = document.getElementById("stopBtn");
  const visitDurationInput = document.getElementById("visitDuration");
  const visitDelayInput = document.getElementById("visitDelay");
  const urlTextarea = document.getElementById("urlTextarea");
  const parseUrlsBtn = document.getElementById("parseUrlsBtn");
  const fileInfo = document.getElementById("fileInfo");
  const progress = document.getElementById("progress");
  const progressBar = document.getElementById("progressBar");
  const progressText = document.getElementById("progressText");
  const uploadArea = document.getElementById("uploadArea");

  let urls = [];
  let isRunning = false;

  // --- Helper Functions ---
  const displayFileInfo = (name, count) => {
    fileInfo.innerHTML = `Source: <strong>${name}</strong><br>Found <strong>${count}</strong> valid URLs.`;
    fileInfo.style.display = "block";
    if (count > 0) {
      showStatus(`Ready to start visiting ${count} profiles.`, "info");
      startBtn.disabled = false;
    } else {
      showStatus("No valid URLs found in the source.", "error");
      startBtn.disabled = true;
    }
  };

  const processExtractedUrls = (extractedUrls, fileName) => {
    // Filter for strings, trim them, and then validate that they are actual URLs.
    const validUrls = extractedUrls
      .filter((item) => typeof item === "string")
      .map((url) => url.trim())
      .filter((url) => {
        try {
          // Use the URL constructor to check if a string is a valid URL
          new URL(url);
          return true;
        } catch (e) {
          return false;
        }
      });

    urls = validUrls;
    displayFileInfo(fileName, urls.length);
  };

  // --- File Parsers ---

  const parseTextUrls = () => {
    const text = urlTextarea.value;
    if (!text) {
      showStatus("Text area is empty.", "error");
      return;
    }
    processExtractedUrls(text.split(/\r?\n/), "Pasted URLs");
  };

  const parseCsvFile = (file) => {
    Papa.parse(file, {
      complete: (results) => {
        const extractedUrls = results.data.flat();
        processExtractedUrls(extractedUrls, file.name);
      },
      error: (err) => {
        showStatus(`CSV parsing error: ${err.message}`, "error");
      },
    });
  };

  const parseTxtFile = (file) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      processExtractedUrls(e.target.result.split(/\r?\n/), file.name);
    };
    reader.onerror = () =>
      showStatus(`Error reading file: ${reader.error}`, "error");
    reader.readAsText(file);
  };

  const parseExcelFile = (file) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target.result);
        const workbook = XLSX.read(data, { type: "array" });
        const firstSheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[firstSheetName];
        const sheetData = XLSX.utils.sheet_to_json(worksheet, { header: 1 });
        const extractedUrls = sheetData.flat();
        processExtractedUrls(
          extractedUrls.filter((u) => u),
          file.name
        );
      } catch (error) {
        showStatus(`Excel parsing error: ${error.message}`, "error");
      }
    };
    reader.onerror = () =>
      showStatus(`Error reading file: ${reader.error}`, "error");
    reader.readAsArrayBuffer(file);
  };

  // --- Main File Handler ---
  const handleFileSelect = (file) => {
    if (!file) return;

    const extension = file.name.split(".").pop().toLowerCase();

    switch (extension) {
      case "csv":
        parseCsvFile(file);
        break;
      case "txt":
        parseTxtFile(file);
        break;
      case "xlsx":
      case "xls":
        parseExcelFile(file);
        break;
      default:
        showStatus(
          "Unsupported file type. Please use CSV, TXT, or Excel files.",
          "error"
        );
    }
  };

  // --- Core Visiting Logic ---
  const startVisiting = () => {
    if (urls.length === 0) {
      showStatus("No URLs to visit.", "error");
      return;
    }

    isRunning = true;
    updateUIForState();

    chrome.runtime.sendMessage({
      type: "start",
      data: {
        urls: urls,
        visitDuration: parseInt(visitDurationInput.value, 10),
        visitDelay: parseInt(visitDelayInput.value, 10),
      },
    });

    progress.style.display = "block";
    updateProgress(0, urls.length);
  };

  const stopVisiting = () => {
    isRunning = false;
    updateUIForState();
    chrome.runtime.sendMessage({ type: "stop" });
    showStatus("Visiting stopped by user.", "info");
  };

  // --- UI Updates ---
  const updateUIForState = () => {
    startBtn.disabled = isRunning || urls.length === 0;
    stopBtn.disabled = !isRunning;
    fileInput.disabled = isRunning;
    uploadArea.style.cursor = isRunning ? "not-allowed" : "pointer";
    urlTextarea.disabled = isRunning;
    parseUrlsBtn.disabled = isRunning;
    visitDurationInput.disabled = isRunning;
    visitDelayInput.disabled = isRunning;
  };

  const updateProgress = (currentIndex, total) => {
    const percentage = total > 0 ? (currentIndex / total) * 100 : 0;
    progressBar.style.width = `${percentage}%`;
    progressText.textContent = `Visiting ${currentIndex} of ${total}`;
  };

  // --- Event Listeners ---
  uploadArea.addEventListener("click", () => {
    if (!isRunning) fileInput.click();
  });
  uploadArea.addEventListener("dragover", (e) => {
    e.preventDefault();
    if (!isRunning) uploadArea.classList.add("dragover");
  });
  uploadArea.addEventListener("dragleave", () =>
    uploadArea.classList.remove("dragover")
  );
  uploadArea.addEventListener("drop", (e) => {
    e.preventDefault();
    uploadArea.classList.remove("dragover");
    if (!isRunning && e.dataTransfer.files.length > 0) {
      handleFileSelect(e.dataTransfer.files[0]);
    }
  });
  fileInput.addEventListener("change", () =>
    handleFileSelect(fileInput.files[0])
  );

  parseUrlsBtn.addEventListener("click", parseTextUrls);
  startBtn.addEventListener("click", startVisiting);
  stopBtn.addEventListener("click", stopVisiting);

  chrome.runtime.onMessage.addListener((message) => {
    switch (message.type) {
      case "update_progress":
        updateProgress(message.data.currentIndex, message.data.total);
        break;
      case "visit_complete":
        isRunning = false;
        updateUIForState();
        showStatus("Finished visiting all profiles!", "success");
        progress.style.display = "none";
        break;
      case "error":
        isRunning = false;
        updateUIForState();
        showStatus(`Error: ${message.data.error}`, "error");
        break;
    }
  });

  // Load initial state
  chrome.storage.local.get(
    ["isRunning", "urls", "currentIndex", "totalUrls"],
    (result) => {
      if (result.isRunning && result.urls) {
        urls = result.urls;
        isRunning = true;
        updateUIForState();
        displayFileInfo("Last session", urls.length);
        updateProgress(result.currentIndex, result.totalUrls);
        progress.style.display = "block";
        showStatus("A session is already in progress.", "info");
      } else {
        // Ensure UI is in a clean state on startup
        updateUIForState();
      }
    }
  );
});
