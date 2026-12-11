from app.agents.pricing_agent import calculate_pricing
from app.agents.margin_agent import MarginAgent

margin_agent = MarginAgent()

# Test 1: Invalid route
print("\n--- INVALID ROUTE TEST ---")
print(calculate_pricing("ROO999", 1070))

# Test 2: Negative margin
print("\n--- NEGATIVE MARGIN TEST ---")
print(margin_agent.calculate_margin(1302, -5))

# Test 3: Margin above 100%
print("\n--- INVALID HIGH MARGIN TEST ---")
print(margin_agent.calculate_margin(1302, 100))

# Test 4: Negative cost
print("\n--- NEGATIVE COST TEST ---")
print(margin_agent.calculate_margin(-1302, 15))