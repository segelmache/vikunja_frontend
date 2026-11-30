import {mutationOptions, queryOptions, useMutation, useQuery} from '@tanstack/vue-query'
import {labelsCreate, labelsDelete, labelsList, labelsUpdate} from '../generated'
import type {Label} from '../generated'
import {fetchAllPages} from '../pagination'
import {isShareView} from '../session'

export const labelKeys = {
	all: ['labels'] as const,
	list: () => [...labelKeys.all, 'list'] as const,
}

export const labelsQuery = () => queryOptions({
	queryKey: labelKeys.list(),
	queryFn: () => fetchAllPages(async page => (await labelsList({query: {page}})).data),
	staleTime: 5 * 60_000,
	enabled: !isShareView(),
})

export const useLabels = () => useQuery(labelsQuery())

export interface LabelFields {
	title: string
	hex_color: string
}

export const createLabelMutationOptions = () => mutationOptions({
	mutationFn: async (fields: LabelFields) => (await labelsCreate({body: fields})).data,
	onSettled: (_d, _e, _f, _r, {client}) => client.invalidateQueries({queryKey: labelKeys.all}),
})

// Tasks carry copies of their labels, so every task list is refreshed too.
export const updateLabelMutationOptions = () => mutationOptions({
	mutationFn: async ({label, changes}: {label: Label, changes: Partial<LabelFields>}) =>
		(await labelsUpdate({path: {id: label.id!}, body: {...label, ...changes} as never})).data,
	onMutate: async ({label, changes}, {client}) => {
		await client.cancelQueries({queryKey: labelKeys.list()})
		const previous = client.getQueryData<Label[]>(labelKeys.list())
		client.setQueryData<Label[]>(labelKeys.list(), current => current?.map(l => l.id === label.id ? {...l, ...changes} : l))
		return {previous}
	},
	onError: (_e, _i, result, {client}) => {
		if (result?.previous) {
			client.setQueryData(labelKeys.list(), result.previous)
		}
	},
	onSettled: (_d, _e, _i, _r, {client}) => Promise.all([
		client.invalidateQueries({queryKey: labelKeys.all}),
		client.invalidateQueries({queryKey: ['tasks']}),
	]),
})

export const deleteLabelMutationOptions = () => mutationOptions({
	mutationFn: async (id: number) => {
		await labelsDelete({path: {id}})
	},
	onSettled: (_d, _e, _i, _r, {client}) => Promise.all([
		client.invalidateQueries({queryKey: labelKeys.all}),
		client.invalidateQueries({queryKey: ['tasks']}),
	]),
})

export const useCreateLabel = () => useMutation(createLabelMutationOptions())
export const useUpdateLabel = () => useMutation(updateLabelMutationOptions())
export const useDeleteLabel = () => useMutation(deleteLabelMutationOptions())
