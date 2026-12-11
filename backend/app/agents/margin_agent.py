
class MarginAgent:

    def calculate_margin(self, cost_per_container, target_margin_percent):

       
        target_margin = target_margin_percent / 100

      
        if target_margin < 0 or target_margin >= 1:
            return {
                "status": "error",
                "message": "Target margin must be between 0 and 100"
            }

        if cost_per_container < 0:
            return {
                "status": "error",
                "message": "Cost cannot be negative"
            }

       
        selling_price = cost_per_container / (1 - target_margin)

        
        profit = selling_price - cost_per_container

      
        actual_margin = (profit / selling_price) * 100

        return {
            "status": "success",
            "cost_per_container": round(cost_per_container, 2),
            "target_margin_percent": target_margin_percent,
            "selling_price": round(selling_price, 2),
            "profit": round(profit, 2),
            "actual_margin_percent": round(actual_margin, 2),
            "message": "Margin calculated successfully"
        }
