# Final design review coverage

Sources checked on 2026-12-04.

- [Professor North comment](https://github.com/xschoen-maker/SE-2-Project-Report/pull/3#issuecomment-6957873613)
- [Second review comment](https://github.com/xschoen-maker/SE-2-Project-Report/pull/3#issuecomment-6957912612)
- [Final assignment](https://oklahomachristian.instructure.com/courses/3207/assignments/82023)
- [Warehouse source stories](https://oklahomachristian.instructure.com/courses/3207/files/790931)
- [Warehouse UI slides](https://oklahomachristian.instructure.com/courses/3207/files/765529)

| Feedback | Features | Final change |
|---|---|---|
| Automatic supplier ordering | [18](../features/feature-18-automatic-supplier-ordering.md) | Enabled daily runs, whole-case orders, minimum validation, on-order/replay protection |
| Directed put-away | [9](../features/feature-9-stock-put-away.md), [19](../features/feature-19-warehouse-management.md) | Claim/skip, receiving door, bin suggestion, location/case scan, next step and completion |
| Directed picking | [11](../features/feature-11-order-picking.md), [19](../features/feature-19-warehouse-management.md) | Walking order, source/item/tub scans, partial-bin pick and packing handoff |
| Separate maintenance subjects | [2](../features/feature-2-company-management.md), [4](../features/feature-4-supplier-management.md), [19](../features/feature-19-warehouse-management.md), [20](../features/feature-20-customer-management.md) | Company, supplier, warehouse and customer/store ownership separated |
| Architecture and technologies | [1](../features/feature-1-worker-accounts-and-access.md) | ADRs 0004–0008 describe client–server, Vue/Vuetify, Node/Express, MySQL/Sequelize and secure sessions |
| More quality attributes | [5](../features/feature-5-inventory-control.md) | Performance, integrity, compatibility, recoverability and auditability added with measurable checks |
| GitHub-viewable C4 images | [2](../features/feature-2-company-management.md) | Context, Container and Deployment SVG exports embedded beside editable drawio |
| Selection and scanner screens | [8](../features/feature-8-supplier-receiving.md), [9](../features/feature-9-stock-put-away.md), [11](../features/feature-11-order-picking.md), [12](../features/feature-12-shipping-verification.md), [13](../features/feature-13-route-and-dispatch-planning.md), [21](../features/feature-21-inventory-counting.md) | Selection lists and focused receiving/put-away/picking/shipping/count/load screens |
| Testable transactions | [5](../features/feature-5-inventory-control.md), [10](../features/feature-10-customer-order-management.md), [12](../features/feature-12-shipping-verification.md), [18](../features/feature-18-automatic-supplier-ordering.md) | Accepted ADR-0003 defines isolation, lock order, rollback, concurrency, lost-response replay and conflicts |
| Partial shipment authorization | [12](../features/feature-12-shipping-verification.md) | Manager-only approval with saved quantities, actor, time, reason, invalidation and explicit remainder |
| Route timing and capacity | [13](../features/feature-13-route-and-dispatch-planning.md) | Loading interval, stop times, state rules, adjacent intervals, late return, truck load and scan checks |
| API role and error consistency | [1](../features/feature-1-worker-accounts-and-access.md), [21](../features/feature-21-inventory-counting.md) | Every endpoint has allowed roles and record scope with shared 400/401/403/404/409/500 contract |
| Customer privacy | [10](../features/feature-10-customer-order-management.md), [17](../features/feature-17-online-customer-ordering.md), [20](../features/feature-20-customer-management.md) | Separate staff and customer routes, field allow-list, own-customer tests and no supplier costs |
| Other course story omissions | [6](../features/feature-6-replenishment-planning.md), [10](../features/feature-10-customer-order-management.md), [15](../features/feature-15-management-reporting.md), [17](../features/feature-17-online-customer-ordering.md), [21](../features/feature-21-inventory-counting.md) | History min/max preview, saved discounts, printable order book and aisle counts |


## Design choices requiring project review

The source material does not set scheduling, capacity units, session timeout, or estimate constants. This design uses one daily automatic run per warehouse, weight in kilograms, a 30-minute idle session limit, and staff-entered minutes per case. These choices are explicit in the relevant feature assumptions and ADRs. Walking order uses staff-entered location sequence instead of a map solver. Supplier transmission remains a printable/fax/manual step with sent audit fields.

The design overview names Figma for the UI. This final extends the HTML prototype and PNG screen-image approach accepted in the draft feedback. It does not create a native Figma file. The delivered format variance is recorded here for grading review.
