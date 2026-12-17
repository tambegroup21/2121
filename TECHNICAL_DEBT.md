# TambeOS — Technical Debt (`TECHNICAL_DEBT.md`)

| ID | Component | Debt Item | Impact | Planned Resolution |
| :--- | :--- | :--- | :--- | :--- |
| TD-001 | `WorkspaceShell.tsx` | Workspace shell (~1,900 lines) houses all 12 tabs in one component. | Maintainability | Split individual module tabs (`CrmTab`, `FinanceTab`, `TeamTab`, `AdminTab`) into focused subcomponents under `src/components/workspace/`. |
| TD-002 | Subcollection Pagination | `loadOrganizationWorkspace` fetches up to 100 latest records per subcollection on load. | Scalability for large tenants | Add cursor-based pagination (`startAfter(lastDoc)`) and `getCountFromServer` KPI queries when tenants exceed 100 records per module. |
| TD-003 | Internationalization (`i18n`) | User-facing copy is currently English-only despite multi-currency and country support. | Global localization (Part 22.2) | Introduce typed translation dictionaries (`en-IN`, `hi-IN`, `en-US`, etc.) cleanly decoupled from components. |
