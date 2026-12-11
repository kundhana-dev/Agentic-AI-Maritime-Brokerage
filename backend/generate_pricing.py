
import pandas as pd
from pathlib import Path

# Locate the backend folder
BASE_DIR = Path(__file__).resolve().parent

# Load existing route data
routes_path = BASE_DIR / "app" / "data" / "routes.csv"
routes_df = pd.read_csv(routes_path)

pricing_records = []

# Generate pricing information for every route
demand_factors = [0.95, 1.00, 1.05]

for index, route in routes_df.iterrows():

    pricing_records.append({
        "pricing_id": f"P{index + 1:03d}",
        "route_id": route["route_id"],
        "fuel_surcharge_usd": round(float(route["base_freight"]) * 0.10, 2),
        "port_charge_usd": 50 + int(route["transhipments"]) * 25,
        "demand_factor": demand_factors[index % 3],
        "risk_surcharge_usd": 30 + int(route["transhipments"]) * 20,
        "target_margin_percent": 15
    })

# Create pricing DataFrame
pricing_df = pd.DataFrame(pricing_records)

# Save pricing.csv
output_path = BASE_DIR / "app" / "data" / "pricing.csv"
pricing_df.to_csv(output_path, index=False)

print("Pricing CSV generated successfully!")
print("Total pricing records:", len(pricing_df))
print(pricing_df.head())
