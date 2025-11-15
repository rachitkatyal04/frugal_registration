# Frugal Testing — Intelligent Registration System (Assignment)

This repository contains:
- A client-side registration form with validation and dependent dropdowns.
- A Selenium Python automation script that implements negative, positive, and logic-validation flows.
- Instructions to run locally and what to submit for Frugal Testing.

## How to run (locally)
1. Serve the `registration/` folder on a local static server:
   ```
   cd registration
   python3 -m http.server 8000
   ```
2. Open http://localhost:8000/index.html to view the form.

3. Run the automation (ensure ChromeDriver is installed and on PATH):
   ```
   pip install selenium
   python3 test_registration.py
   ```

## Files
- index.html, styles.css, script.js — front-end source
- test_registration.py — Selenium automation (saves screenshots to ./screenshots)
- logs.txt — automation run logs
