// An app module that uses a component of the kit and no chart, imported through the kit's `exports`. It hands it to the
// page, so an app build, which keeps no export of its entry, keeps it.
import { Tooltip } from '@aloong-planet/ui'

Object.assign(globalThis, { kit: { Tooltip } })
