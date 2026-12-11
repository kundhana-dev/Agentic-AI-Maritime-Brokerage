
from app.services.quotation_service import QuotationService

quotation_service = QuotationService()

result = quotation_service.generate_quotation(
    origin="Chennai",
    destination="Dubai",
    cargo_type="Electronics",
    containers=2
)

print("\n===== COMPLETE QUOTATION =====")
print(result)
