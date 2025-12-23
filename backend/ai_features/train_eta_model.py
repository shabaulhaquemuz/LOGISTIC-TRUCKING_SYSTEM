import numpy as np
import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.ensemble import RandomForestRegressor
import joblib
import os

# ================= CONFIG =================
NUM_SAMPLES = 3000
MODEL_PATH = "backend/ai_features/models/eta_model.pkl"

np.random.seed(42)

# ================= DATA GENERATION =================
distance_km = np.random.uniform(5, 300, NUM_SAMPLES)
pickup_hour = np.random.randint(0, 24, NUM_SAMPLES)
pickup_day = np.random.randint(0, 7, NUM_SAMPLES)

def traffic_proxy(hour):
    if 0 <= hour <= 6:
        return 0  # low
    elif 7 <= hour <= 10:
        return 2  # high
    elif 11 <= hour <= 16:
        return 1  # medium
    elif 17 <= hour <= 21:
        return 2  # high
    else:
        return 1  # medium

traffic = np.array([traffic_proxy(h) for h in pickup_hour])

# Base speed affected by traffic
base_speed = np.random.uniform(40, 60, NUM_SAMPLES)  # kmph
traffic_factor = np.where(traffic == 2, 0.65, np.where(traffic == 1, 0.8, 1.0))

effective_speed = base_speed * traffic_factor

travel_time_hours = distance_km / effective_speed
travel_duration_minutes = travel_time_hours * 60

# Add noise
travel_duration_minutes += np.random.normal(0, 10, NUM_SAMPLES)

# ================= DATAFRAME =================
df = pd.DataFrame({
    "distance_km": distance_km,
    "pickup_hour": pickup_hour,
    "pickup_day": pickup_day,
    "traffic_proxy": traffic,
    "travel_duration_minutes": travel_duration_minutes
})

# ================= TRAIN MODEL =================
X = df[["distance_km", "pickup_hour", "pickup_day", "traffic_proxy"]]
y = df["travel_duration_minutes"]

X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.2, random_state=42
)

model = RandomForestRegressor(
    n_estimators=150,
    max_depth=12,
    random_state=42
)

model.fit(X_train, y_train)

# ================= SAVE MODEL =================
os.makedirs(os.path.dirname(MODEL_PATH), exist_ok=True)
joblib.dump(model, MODEL_PATH)

print("✅ ETA ML model trained and saved successfully")
