---
name: Performance & Scalability
description: Database indexes, server-side pagination, backend prediction lock validation
type: feature
---
- DB indexes on predictions(company_id, participant_id, match_id), participants(company_id, email, active), matches(status, datetime, round_id), rankings_cache(company_id+round_id, company_id+position), company_users(user_id, company_id), user_roles(user_id)
- Participants page uses server-side pagination (PAGE_SIZE=50) with debounced search and status filter pushed to DB query
- Backend trigger `trg_validate_prediction_lock` blocks insert/update on predictions when match is < 1 hour away or finished/cancelled
- Rankings only recalculated via trigger when match status changes to finished (not on page load)
- Export fetches all participants separately from paginated view
