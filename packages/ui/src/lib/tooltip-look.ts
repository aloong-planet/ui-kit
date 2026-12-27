// The look of a tooltip, shared by the Tooltip and the charts' tooltip (charts::REQ-005/AC-03).

// Its stacking order: components::REQ-001/AC-06
export const tooltipLayerClass = "z-70"

// A floating surface (components::REQ-008/AC-04, components::REQ-001/AC-03). Its text: components::REQ-001/AC-05.
export const tooltipClass =
  "max-w-[440px] rounded-xl bg-tooltip px-2.5 py-1.5 text-sm text-tooltip-foreground shadow-tooltip outline-none frost"
