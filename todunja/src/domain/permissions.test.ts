import {describe, expect, it} from 'vitest'
import {canAdmin, canWrite} from './permissions'

describe('project permissions', () => {
	it('follow the level the server reports', () => {
		expect([0, 1, 2].map(max_permission => canWrite({max_permission}))).toEqual([false, true, true])
		expect([0, 1, 2].map(max_permission => canAdmin({max_permission}))).toEqual([false, false, true])
	})

	it('allow nothing while the level is unknown', () => {
		expect(canWrite({id: 1, max_permission: null})).toBe(false)
		expect(canAdmin(undefined)).toBe(false)
	})
})
