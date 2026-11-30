import {onBeforeUnmount, onMounted, type Ref} from 'vue'

// On iOS the on-screen keyboard covers the layout viewport instead of shrinking it.
// Expose its height as --kb-inset so bottom-anchored UI can sit right above it.
export function useKeyboardInset(target: Ref<HTMLElement | null>): void {
	const viewport = typeof window !== 'undefined' ? window.visualViewport : null

	function update() {
		if (viewport && target.value) {
			const inset = Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop)
			target.value.style.setProperty('--kb-inset', `${inset}px`)
		}
	}

	onMounted(() => {
		viewport?.addEventListener('resize', update)
		viewport?.addEventListener('scroll', update)
		update()
	})
	onBeforeUnmount(() => {
		viewport?.removeEventListener('resize', update)
		viewport?.removeEventListener('scroll', update)
	})
}
