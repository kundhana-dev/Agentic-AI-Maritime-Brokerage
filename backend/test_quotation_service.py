from app.services.quotation_service import QuotationService

service = QuotationService()

result = service.generate_quotation(
    origin="Chennai",
    destination="Dubai",
    cargo_type="Electronics",
    containers=2
)

print("\n--- COMPLETE QUOTATION ---")
print(result)