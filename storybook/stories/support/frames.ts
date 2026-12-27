// Waiting for the page to settle, for the stories and the interaction tests: until the next animation frame, or until
// `count` frames have passed

export const frame = () => new Promise((resolve) => requestAnimationFrame(resolve))

// Until the transitions running on `element` and inside it have ended (components::REQ-001/AC-04), so that what is read
// is what a surface that opens settles on; at once where the system asks for reduced motion
export async function settled(element: Element): Promise<void> {
  const running = element.getAnimations({ subtree: true }).filter((animation) => animation instanceof CSSTransition)
  await Promise.allSettled(running.map((animation) => animation.finished))
}

export async function frames(count: number): Promise<void> {
  for (let index = 0; index < count; index++) await frame()
}
