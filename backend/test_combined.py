from app.agents.pricing_agent import calculate_pricing
from app.agents.margin_agent import MarginAgent


# Step 1: Get pricing details
pricing_result = calculate_pricing("ROO2", 1070)

print("\n--- PRICING AGENT OUTPUT ---")
print(pricing_result)


# Step 2: Check pricing result
if pricing_result["status"] == "success":

    cost = pricing_result["demand_adjusted_cost"]
    margin = pricing_result["target_margin_percent"]

    # Step 3: Calculate margin
    margin_agent = MarginAgent()

    margin_result = margin_agent.calculate_margin(
        cost,
        margin
    )

    print("\n--- MARGIN AGENT OUTPUT ---")
    print(margin_result)

else:
    print("Pricing calculation failed.")