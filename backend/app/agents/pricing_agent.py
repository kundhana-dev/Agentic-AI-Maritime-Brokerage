
import os
import pandas as pd



current_file = os.path.abspath(__file__)
project_root = os.path.dirname(
    os.path.dirname(os.path.dirname(current_file))
)

pricing_path = os.path.join(
    project_root, "app", "data", "pricing.csv"
)


pricing_df = pd.read_csv(pricing_path)


def calculate_pricing(route_id, base_freight):

    
    pricing_row = pricing_df[
        pricing_df["route_id"] == route_id
    ]

    if pricing_row.empty:
        return {
            "status": "not_found",
            "message": f"No pricing data found for route {route_id}"
        }

    
    fuel = float(pricing_row.iloc[0]["fuel_surcharge_usd"])
    port = float(pricing_row.iloc[0]["port_charge_usd"])
    risk = float(pricing_row.iloc[0]["risk_surcharge_usd"])
    demand_factor = float(pricing_row.iloc[0]["demand_factor"])
    target_margin = float(
        pricing_row.iloc[0]["target_margin_percent"]
    )

    
    operating_cost = base_freight + fuel + port + risk

    
    demand_adjusted_cost = operating_cost * demand_factor

    return {
        "status": "success",
        "route_id": route_id,
        "base_freight": round(base_freight, 2),
        "fuel_surcharge": fuel,
        "port_charge": port,
        "risk_surcharge": risk,
        "demand_factor": demand_factor,
        "operating_cost": round(operating_cost, 2),
        "demand_adjusted_cost": round(demand_adjusted_cost, 2),
        "target_margin_percent": target_margin
    }
