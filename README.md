# LinkedIn Profile Visitor

![Version](https://img.shields.io/badge/version-1.0-blue)
![Manifest](https://img.shields.io/badge/manifest-V3-green)
![License](https://img.shields.io/badge/license-MIT-lightgrey)

A lightweight and efficient Chrome Extension built to automate LinkedIn profile visits. This tool helps users automate networking or lead generation tasks by visiting a list of profiles with customizable time intervals to ensure natural browsing behavior.

---

## 🚀 Features

- **Flexible Data Input:**
  - **File Upload:** Supports **CSV**, **TXT**, and **Excel (.xlsx, .xls)** formats.
  - **Drag-and-Drop:** Intuitive file upload area.
  - **Manual Entry:** Direct copy-paste area for LinkedIn URLs.
- **Controlled Automation:**
  - **Visit Duration:** Set how many seconds the extension stays on each profile (1-30s).
  - **Interval Delay:** Add a buffer between visits to mimic human interaction (1-30s).
- **Smart Progress Tracking:**
  - Real-time progress bar and status updates.
  - Session persistence (remembers your progress even if the popup is closed).
- **Modern Architecture:** Built on Chrome Manifest V3 using background service workers for reliable task management.

---

## 🛠️ Technical Stack

- **Core:** JavaScript (ES6+), HTML5, CSS3.
- **Libraries:**
  - [PapaParse](https://www.papaparse.com/) - Used for high-performance CSV and TXT parsing.
  - [SheetJS (XLSX)](https://sheetjs.com/) - Used for processing Excel spreadsheets.
- **Platform:** Chrome Extension API (Manifest V3).

---

## 📥 Installation

Follow these steps to get the extension running in your browser:

1. **Clone the Repository:**
   ```bash
   git clone [https://github.com/MihirKalani/LinkedIn-Extension.git](https://github.com/MihirKalani/LinkedIn-Extension.git)
