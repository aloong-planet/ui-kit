// An app module that uses the bar chart, the one-time code field, the select, the segmented control, the slider and the
// tabs, imported through the kit's `exports`. It hands them to the page, so an app build, which keeps no export of its
// entry, keeps them.
import { BarChart, OtpField, SegmentedControl, Select, Slider, Tabs } from '@aloong-planet/ui'

Object.assign(globalThis, { kit: { BarChart, OtpField, SegmentedControl, Select, Slider, Tabs } })
