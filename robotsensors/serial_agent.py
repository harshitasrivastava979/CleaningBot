import requests
import time
import random


BACKEND_URL = "http://localhost:8080"
JOB_ID = 9
AUTH = ("robot", "secret")
INTERVAL = 0.15  # seconds

def generate_payload(elapsed_seconds):
    """Simulate one telemetry snapshot"""
    return {
        "motorState": random.choice(["FORWARD", "LEFT", "RIGHT", "STOP"]),
        "frontCm": random.randint(20, 100),
        "leftCm": random.randint(20, 100),
        "rightCm": random.randint(20, 100),
        "dirtDetected": random.choice([True, False]),
        "batteryLevelPercent": random.randint(50, 100),
        "elapsedSeconds": elapsed_seconds,
        "areaCoveredCm2": random.randint(1000, 10000)
    }

def main():
    elapsed = 0
    print(f"🚀 Starting telemetry loop for job {JOB_ID} ...")
    while True:
        try:
            payload = generate_payload(elapsed)
            url = f"{BACKEND_URL}/api/telemetry/{JOB_ID}"
            r = requests.post(url, json=payload, auth=AUTH, timeout=1)

            if r.status_code == 200 or r.status_code == 201:
                print(f"✅ Sent: {payload}")
            else:
                print(f"⚠️ Failed ({r.status_code}): {r.text}")

        except Exception as e:
            print(f"❌ Error: {e}")

        elapsed += INTERVAL
        time.sleep(INTERVAL)

if __name__ == "__main__":
    main()
