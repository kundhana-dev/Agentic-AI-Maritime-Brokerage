
from app.agents.route_agent import RouteAgent
from app.agents.pricing_agent import calculate_pricing
from app.agents.margin_agent import MarginAgent


class QuotationService:

    def __init__(self):
        self.route_agent = RouteAgent()
        self.margin_agent = MarginAgent()

    def generate_quotation(
        self,
        origin: str,
        destination: str,
        cargo_type: str,
        containers: int,
        selected_route_id: str | None = None
    ):

        # Step 1: Get available route recommendations
        route_result = self.route_agent.analyze_route(
            origin=origin,
            destination=destination,
            cargo_type=cargo_type,
            containers=containers
        )

        if route_result.get("status") != "success":
            return route_result

        # Step 2: Identify the selected route
        route_id = (
            selected_route_id
            if selected_route_id
            else route_result.get("recommended_route")
        )

        # Find the selected route in the candidate routes
        selected_route = next(
            (
                route for route in route_result.get("all_route_options", [])
                if str(route.get("route_id", "")).strip().upper()
                == str(route_id).strip().upper()
            ),
            None
        )

        if selected_route is None:
            return {
                "status": "error",
                "message": f"Selected route {route_id} is not available."
            }

        # Get the selected route's actual freight
        freight_per_container = selected_route.get(
            "base_freight_usd",
            selected_route.get("base_freight")
        )

        if freight_per_container is None:
            return {
                "status": "error",
                "message": "Freight information is unavailable for the selected route."
            }

        freight_per_container = float(freight_per_container)

        # Get selected route details
        transit_time = selected_route.get(
            "transit_days",
            selected_route.get("transit_time_days")
        )

        route_score = selected_route.get("route_score")

        # Step 3: Calculate pricing
        pricing_result = calculate_pricing(
            route_id=route_id,
            base_freight=freight_per_container
        )

        if pricing_result.get("status") != "success":
            return pricing_result

        adjusted_cost = pricing_result.get(
            "demand_adjusted_cost"
        )

        target_margin = pricing_result.get(
            "target_margin_percent"
        )

        # Step 4: Calculate margin and selling price
        margin_result = self.margin_agent.calculate_margin(
            cost_per_container=adjusted_cost,
            target_margin_percent=target_margin
        )

        if margin_result.get("status") != "success":
            return margin_result

        # Step 5: Calculate total quotation
        total_freight = freight_per_container * containers

        total_adjusted_cost = adjusted_cost * containers

        total_quotation = (
            margin_result["selling_price"] * containers
        )

        total_profit = margin_result["profit"] * containers

        # Step 6: Return complete quotation
        return {
            "status": "success",

            "origin": origin,
            "destination": destination,
            "cargo_type": cargo_type,
            "containers": containers,

            "recommended_route": route_id,
            "route_score": route_score,
            "transit_time_days": transit_time,

            "freight_per_container_usd": freight_per_container,
            "total_freight_usd": round(total_freight, 2),

            "fuel_surcharge_usd": pricing_result["fuel_surcharge"],
            "port_charge_usd": pricing_result["port_charge"],
            "risk_surcharge_usd": pricing_result["risk_surcharge"],
            "demand_factor": pricing_result["demand_factor"],

            "operating_cost_per_container_usd":
                pricing_result["operating_cost"],

            "adjusted_cost_per_container_usd": adjusted_cost,
            "total_adjusted_cost_usd": round(
                total_adjusted_cost, 2
            ),

            "target_margin_percent": target_margin,
            "selling_price_per_container_usd":
                margin_result["selling_price"],

            "total_quotation_usd": round(total_quotation, 2),

            "profit_per_container_usd": margin_result["profit"],
            "total_profit_usd": round(total_profit, 2),

            "actual_margin_percent":
                margin_result["actual_margin_percent"],

            "alternatives": route_result.get("alternatives", []),

            "message": "Quotation generated successfully."
        }
