
from app.agents.margin_agent import MarginAgent

margin_agent = MarginAgent()

result = margin_agent.calculate_margin(
    cost_per_container=1302,
    target_margin_percent=15
)

print(result)
