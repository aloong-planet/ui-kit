import { Button, type ButtonProps } from '@aloong-planet/ui'

// The Sizes story exercises all four supported large variants through this same public entry point.
// components::REQ-002/AC-04
export const unsizedLink = (props: Extract<ButtonProps, { variant: 'link' }>): undefined => props.size
// @ts-expect-error a link cannot request a large target
export const sizedLink = <Button variant="link" size="lg">Open</Button>
// @ts-expect-error large text buttons need a label
export const unlabelled = <Button size="lg" />
// @ts-expect-error icon-only buttons have no large size
export const icon = <Button size="icon-lg" aria-label="Add"><svg /></Button>
