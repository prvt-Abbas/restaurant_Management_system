import os
import time

from selenium import webdriver
from selenium.webdriver.chrome.options import Options
from selenium.webdriver.chrome.service import Service
from selenium.webdriver.common.by import By

APP_URL = os.environ.get("APP_URL", "http://localhost:5000")

options = Options()
options.add_argument("--headless=new")
options.add_argument("--no-sandbox")
options.add_argument("--disable-dev-shm-usage")

driver = webdriver.Chrome(
    service=Service("/usr/bin/chromedriver"), options=options
)

try:
    driver.get(APP_URL)
    assert "Restaurant" in driver.title, f"Unexpected title: {driver.title}"

    deadline = time.time() + 30
    status = ""
    while time.time() < deadline:
        status = driver.find_element(By.ID, "apiStatus").text
        if "Connected to backend" in status:
            break
        time.sleep(2)
    assert "Connected to backend" in status, f"Backend not connected: {status}"

    driver.find_element(By.ID, "loginBtn").click()
    time.sleep(2)
    assert driver.find_element(By.ID, "pageTitle").text == "Dashboard"

    print("Selenium test PASSED: login page, backend connection and dashboard OK")
finally:
    driver.quit()
