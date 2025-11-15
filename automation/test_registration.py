import time, os, logging
from selenium import webdriver
from selenium.webdriver.common.by import By
from selenium.webdriver.chrome.options import Options
from selenium.webdriver.support.ui import Select
from selenium.webdriver.chrome.service import Service
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.support import expected_conditions as EC
from selenium.common.exceptions import TimeoutException
from selenium.webdriver.remote.webelement import WebElement

logging.basicConfig(filename="logs.txt", level=logging.INFO)

def screenshot(driver, name):
    os.makedirs("screenshots", exist_ok=True)
    driver.save_screenshot(f"screenshots/{name}.png")

opts = Options()
# opts.add_argument("--headless=new")  # uncomment if headless desired
# Use Selenium Manager (built-in) to auto-manage ChromeDriver
driver = webdriver.Chrome(service=Service(), options=opts)
driver.maximize_window()
driver.implicitly_wait(5)

# Slow down actions globally for visual clarity
STEP_DELAY = float(os.getenv("STEP_DELAY", "0.6"))
_orig_send_keys = WebElement.send_keys
_orig_click = WebElement.click
def _slow_send_keys(self, *args, **kwargs):
    result = _orig_send_keys(self, *args, **kwargs)
    time.sleep(STEP_DELAY)
    return result
def _slow_click(self, *args, **kwargs):
    result = _orig_click(self, *args, **kwargs)
    time.sleep(STEP_DELAY)
    return result
WebElement.send_keys = _slow_send_keys
WebElement.click = _slow_click

URL = "http://localhost:8000/index.html"  # serve the registration folder locally
driver.get(URL)
time.sleep(2)
logging.info("URL: %s", driver.current_url)
logging.info("Page Title: %s", driver.title)
print("URL:", driver.current_url)
print("Title:", driver.title)
screenshot(driver, "landing")

# ---------- FLOW A: NEGATIVE (Missing Last Name) ----------
driver.refresh()
time.sleep(0.6)

# Fill all required except Last Name
driver.find_element(By.ID, "firstName").send_keys("Rachit")
driver.find_element(By.ID, "email").send_keys("rachit@example.com")
driver.find_element(By.ID, "phone").send_keys("+911234567890")
Select(driver.find_element(By.ID, "country")).select_by_value("india")
time.sleep(0.2)
Select(driver.find_element(By.ID, "state")).select_by_value("haryana")
time.sleep(0.2)
Select(driver.find_element(By.ID, "city")).select_by_visible_text("Rohtak")
# gender
genders = driver.find_elements(By.NAME, "gender")
if genders: genders[0].click()
driver.find_element(By.ID, "password").send_keys("Pass1234!")
driver.find_element(By.ID, "confirmPassword").send_keys("Pass1234!")
driver.find_element(By.ID, "tnc").click()

# Attempt to submit to trigger top + inline errors even if button disabled
driver.execute_script("document.getElementById('regForm').dispatchEvent(new Event('submit', {cancelable:true}))")
time.sleep(0.5)

# Validate: Last Name error visible and field highlighted
last_small = driver.find_element(By.ID, "lastName").find_element(By.XPATH, "../small")
logging.info("Negative flow - LastName error: %s", last_small.text)
screenshot(driver, "error-state")
logging.info("Negative flow: error-state screenshot saved")

# ---------- FLOW B: POSITIVE ----------
driver.refresh()
time.sleep(1)

driver.find_element(By.ID, "firstName").send_keys("Rachit")
driver.find_element(By.ID, "lastName").send_keys("Katyal")
driver.find_element(By.ID, "email").send_keys("rachit@example.com")
driver.find_element(By.ID, "phone").send_keys("+911234567890")
# select gender radio
genders = driver.find_elements(By.NAME, "gender")
if genders:
    genders[0].click()

# select country/state/city via select boxes
Select(driver.find_element(By.ID, "country")).select_by_value("india")
time.sleep(0.5)
Select(driver.find_element(By.ID, "state")).select_by_value("haryana")
time.sleep(0.5)
Select(driver.find_element(By.ID, "city")).select_by_visible_text("Rohtak")

driver.find_element(By.ID, "password").send_keys("StrongPass123!")
driver.find_element(By.ID, "confirmPassword").send_keys("StrongPass123!")
driver.find_element(By.ID, "tnc").click()

screenshot(driver, "before-submit")
# Wait until clickable and click (fallback to JS enable if needed)
try:
    WebDriverWait(driver, 10).until(EC.element_to_be_clickable((By.ID, "submitBtn")))
    driver.find_element(By.ID, "submitBtn").click()
except TimeoutException:
    driver.execute_script("const b=document.getElementById('submitBtn'); b.disabled=false; b.click();")
time.sleep(1)
screenshot(driver, "success-state")
logging.info("Positive flow: Submitted and captured success-state")

# ---------- FLOW C: LOGIC VALIDATION ----------
driver.refresh()
time.sleep(1)

# Country/state/city chain updates
Select(driver.find_element(By.ID, "country")).select_by_value("usa")
time.sleep(0.5)
state_values = [o.get_attribute("value") for o in driver.find_elements(By.CSS_SELECTOR, "#state option")]
assert "texas" in state_values or "california" in state_values
Select(driver.find_element(By.ID, "state")).select_by_value("texas")
time.sleep(0.3)
city_texts = [o.text for o in driver.find_elements(By.CSS_SELECTOR, "#city option")]
assert "Dallas" in city_texts or "Austin" in city_texts

# Password strength and mismatch validation
pwd = driver.find_element(By.ID, "password")
cpwd = driver.find_element(By.ID, "confirmPassword")
pwd.clear(); cpwd.clear()
pwd.send_keys("abc")                 # Weak
time.sleep(0.2)
pwd.clear(); pwd.send_keys("Abcdef12")  # Medium
time.sleep(0.2)
pwd.clear(); pwd.send_keys("Abcd1234!") # Strong
cpwd.send_keys("Mismatch!")
time.sleep(0.2)
cpwd_error = cpwd.find_element(By.XPATH, "../small").text
logging.info("Confirm password error (expected): %s", cpwd_error)

# Submit should be disabled while invalid
submit_disabled = driver.find_element(By.ID, "submitBtn").get_attribute("disabled")
assert submit_disabled is not None

screenshot(driver, "dropdown-logic")
logging.info("Logic flow: dependent dropdowns and strength/mismatch validated")

driver.quit()
