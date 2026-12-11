
import os
import pandas as pd


class RouteAgent:

    def __init__(self):

        # Find the project root directory
        current_file = os.path.abspath(__file__)

        project_root = os.path.dirname(
            os.path.dirname(
                os.path.dirname(current_file)
            )
        )

        # Location of route dataset
        self.dataset_path = os.path.join(
            project_root,
            "app",
            "data",
            "routes.csv"
        )

        # Load route dataset using Pandas
        self.dataframe = pd.read_csv(self.dataset_path)

        # Handle missing values
        self.dataframe = self.dataframe.fillna("")

        # Convert dataset into a list of dictionaries
        self.routes = self.dataframe.to_dict(orient="records")

        # Check missing transit_days values
        missing_transit = [
            route.get("route_id", "Unknown")
            for route in self.routes
            if not str(route.get("transit_days", "")).strip()
        ]

        print("\n========== DATASET DETAILS ==========")
        print("Dataset path:", self.dataset_path)
        print("Total routes loaded:", len(self.routes))
        print("Pandas integration: Successful")

        print("\n========== TRANSIT TIME CHECK ==========")
        print("Routes missing transit_days:", len(missing_transit))
        print("Missing route IDs:", missing_transit)

        print("\nAll Origin-Destination route counts:")

        route_counts = {}

        for route in self.routes:
            key = (
                str(route["origin"]).strip(),
                str(route["destination"]).strip()
            )

            route_counts[key] = route_counts.get(key, 0) + 1

        for (origin, destination), count in route_counts.items():
            print(f"{origin} -> {destination}: {count} routes")

        print("====================================\n")

    # Get unique origin and destination ports
    def get_ports(self):

        origins = sorted({
            str(route["origin"]).strip()
            for route in self.routes
            if str(route.get("origin", "")).strip()
        })

        destinations = sorted({
            str(route["destination"]).strip()
            for route in self.routes
            if str(route.get("destination", "")).strip()
        })

        return {
            "origins": origins,
            "destinations": destinations
        }

    # Get dataset summary for admin dashboard
    def get_dataset_summary(self):

        unique_pairs = {
            (
                str(route["origin"]).strip(),
                str(route["destination"]).strip()
            )
            for route in self.routes
            if str(route.get("origin", "")).strip()
            and str(route.get("destination", "")).strip()
        }

        ports = self.get_ports()

        return {
            "total_routes": len(self.routes),
            "total_origins": len(ports["origins"]),
            "total_destinations": len(ports["destinations"]),
            "available_routes": len(unique_pairs)
        }

    # Analyze and recommend maritime routes
    def analyze_route(
        self,
        origin,
        destination,
        cargo_type,
        containers
    ):

        # Find matching candidate routes
        matching_routes = [
            route.copy()
            for route in self.routes
            if str(route["origin"]).strip().lower()
            == origin.strip().lower()
            and str(route["destination"]).strip().lower()
            == destination.strip().lower()
        ]

        if not matching_routes:
            return {
                "status": "error",
                "message": (
                    "No route found for the given origin and destination"
                )
            }

        # Normalize values between 0 and 1
        def normalize(value, minimum, maximum):

            if maximum == minimum:
                return 0.0

            return (value - minimum) / (maximum - minimum)

        # Convert kilometres into nautical miles
        def get_distance_nm(route):

            if str(route.get("distance_nm", "")).strip():
                return float(route["distance_nm"])

            return float(route["distance_km"]) * 0.5399568

        # Support existing and mentor dataset freight column names
        def get_base_freight(route):

            if str(route.get("base_freight_usd", "")).strip():
                return float(route["base_freight_usd"])

            return float(route["base_freight"])

        # Mentor's scoring weights
        weights = {
            "transit_time": 0.40,
            "distance": 0.25,
            "transhipments": 0.35
        }

        # Get route values
        times = [
            float(route["transit_days"])
            for route in matching_routes
        ]

        distances = [
            float(route["distance_km"])
            if str(route.get("distance_km", "")).strip()
            else get_distance_nm(route)
            for route in matching_routes
        ]

        stops = [
            float(route["transhipments"])
            for route in matching_routes
        ]

        min_time, max_time = min(times), max(times)
        min_distance, max_distance = min(distances), max(distances)
        min_stops, max_stops = min(stops), max(stops)

        # Score every candidate route
        for route in matching_routes:

            time_score = normalize(
                float(route["transit_days"]),
                min_time,
                max_time
            )

            distance_value = (
                float(route["distance_km"])
                if str(route.get("distance_km", "")).strip()
                else get_distance_nm(route)
            )

            distance_score = normalize(
                distance_value,
                min_distance,
                max_distance
            )

            stop_score = normalize(
                float(route["transhipments"]),
                min_stops,
                max_stops
            )

            # Weighted contributions
            time_contribution = time_score * weights["transit_time"]
            distance_contribution = distance_score * weights["distance"]
            stop_contribution = stop_score * weights["transhipments"]

            # Existing balanced score: lower is better
            balanced_score = (
                time_contribution
                + distance_contribution
                + stop_contribution
            )

            route["balanced_score"] = round(balanced_score, 3)

            # Preserve existing detailed score breakdown
            route["score_breakdown"] = {
                "transit_time": {
                    "normalized_score": round(time_score, 4),
                    "weight": weights["transit_time"],
                    "weighted_score": round(time_contribution, 4)
                },
                "distance": {
                    "normalized_score": round(distance_score, 4),
                    "weight": weights["distance"],
                    "weighted_score": round(distance_contribution, 4)
                },
                "transhipments": {
                    "normalized_score": round(stop_score, 4),
                    "weight": weights["transhipments"],
                    "weighted_score": round(stop_contribution, 4)
                }
            }

            # Comparison scores: higher is better
            route["route_score"] = round(
                (1 - balanced_score) * 100,
                2
            )

            # Mentor's comparison score breakdown
            route["comparison_score_breakdown"] = {
                "transit_score": round(
                    (1 - time_score) * 100, 2
                ),
                "distance_score": round(
                    (1 - distance_score) * 100, 2
                ),
                "transshipment_score": round(
                    (1 - stop_score) * 100, 2
                )
            }

        # Cheapest route
        cheapest_route = min(
            matching_routes,
            key=lambda route: get_base_freight(route)
        )

        # Fastest route
        fastest_route = min(
            matching_routes,
            key=lambda route: float(route["transit_days"])
        )

        # Rank routes using balanced scoring
        ranked_routes = sorted(
            matching_routes,
            key=lambda route: route["balanced_score"]
        )

        balanced_route = ranked_routes[0]

        # Add ranking to every candidate
        for rank, route in enumerate(ranked_routes, start=1):
            route["rank"] = rank

        # Prepare existing recommendation details
        def get_route_details(route):

            return {
                "route_id": route["route_id"],
                "base_freight_per_container": get_base_freight(route),
                "transit_time_days": int(float(route["transit_days"])),
                "distance_km": (
                    int(float(route["distance_km"]))
                    if str(route.get("distance_km", "")).strip()
                    else None
                ),
                "transhipments": int(float(route["transhipments"])),
                "route_type": route["route_type"],
                "balanced_score": route["balanced_score"],
                "score_breakdown": route["score_breakdown"]
            }

        # Calculate freight quotation
        def calculate_quotation(route):

            base_freight = get_base_freight(route)

            total_freight = base_freight * containers

            return {
                "route_id": route["route_id"],
                "base_freight_per_container": base_freight,
                "number_of_containers": containers,
                "total_freight": total_freight
            }

        # Build the mentor's Route Comparison alternative format
        alternatives = []

        for rank, route in enumerate(
            ranked_routes[1:],
            start=2
        ):

            alternatives.append({
                "rank": rank,
                "route_id": route["route_id"],
                "route_type": route["route_type"],
                "transit_days": int(float(route["transit_days"])),
                "distance_nm": round(get_distance_nm(route), 2),
                "transshipments": int(float(route["transhipments"])),

                "route_score": route["route_score"],

                "base_freight_usd": get_base_freight(route),

                "score_breakdown": route["comparison_score_breakdown"],

                # Keep the detailed breakdown available too
                "detailed_score_breakdown": route["score_breakdown"]
            })

        # Recommended route comparison details
        recommended_comparison = {
            "route_id": balanced_route["route_id"],
            "route_type": balanced_route["route_type"],
            "transit_days": int(float(balanced_route["transit_days"])),
            "distance_nm": round(get_distance_nm(balanced_route), 2),
            "transshipments": int(float(balanced_route["transhipments"])),
            "route_score": balanced_route["route_score"],
            "base_freight_usd": get_base_freight(balanced_route),
            "score_breakdown": balanced_route["comparison_score_breakdown"]
        }

        # Return complete Route Comparison API response
        return {
            "status": "success",
            "origin": origin,
            "destination": destination,
            "cargo_type": cargo_type,
            "containers": containers,

            # New Route Comparison fields
            "recommended_route": balanced_route["route_id"],
            "recommendation_rank": 1,
            "candidate_routes": len(matching_routes),

            "route_type": balanced_route["route_type"],
            "transit_time_days": int(float(balanced_route["transit_days"])),
            "distance_nm": round(get_distance_nm(balanced_route), 2),
            "transhipments": int(float(balanced_route["transhipments"])),
            "route_score": balanced_route["route_score"],
            "score_breakdown": balanced_route["comparison_score_breakdown"],
            "base_freight_usd": get_base_freight(balanced_route),

            "recommended_route_details": recommended_comparison,
            "alternatives": alternatives,

            # Existing project recommendation system
            "recommendation_method": (
                "Cheapest, Fastest and Balanced Route Optimization"
            ),

            "scoring_weights": {
                "transit_time": "40%",
                "distance": "25%",
                "transhipments": "35%"
            },

            "score_explanation": (
                "The balanced score uses normalized penalties, where lower "
                "is better. The comparison route score converts this into "
                "a 0-100 quality score, where higher is better."
            ),

            "cheapest_recommendation": {
                **get_route_details(cheapest_route),
                "reason": (
                    "Selected because it has the lowest base freight per container."
                )
            },

            "fastest_recommendation": {
                **get_route_details(fastest_route),
                "reason": (
                    "Selected because it has the shortest transit time."
                )
            },

            "balanced_recommendation": {
                **get_route_details(balanced_route),
                "reason": (
                    "Selected using weighted evaluation of transit time (40%), "
                    "distance (25%) and transhipments (35%)."
                )
            },

            # Freight quotations for all three recommendations
            "cheapest_quotation": calculate_quotation(cheapest_route),
            "fastest_quotation": calculate_quotation(fastest_route),
            "balanced_quotation": calculate_quotation(balanced_route),

            # Preserve previous response fields
            "transit_time_options": [
                {
                    "route_id": route["route_id"],
                    "origin": route["origin"],
                    "destination": route["destination"],
                    "transit_time_days": int(float(route["transit_days"]))
                }
                for route in ranked_routes
            ],

            "distance_km": (
                int(float(balanced_route["distance_km"]))
                if str(balanced_route.get("distance_km", "")).strip()
                else None
            ),

            "base_freight": get_base_freight(balanced_route),
            "balanced_score": balanced_route["balanced_score"],

            # All candidate routes with their ranking and scores
            "all_route_options": ranked_routes,

            "reason": (
                "Candidate routes are scored, ranked and compared. "
                "The best balanced route is recommended, with alternatives."
            )
        }
