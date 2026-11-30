// Tasks are ordered by a float position; a dropped task takes the midpoint of its new neighbours.
const GAP = 65536

export function positionBetween(prev: number | undefined, next: number | undefined): number {
	if (prev === undefined && next === undefined) {
		return GAP
	}
	if (prev === undefined) {
		return next! > 0 ? next! / 2 : next! - GAP
	}
	if (next === undefined) {
		return prev + GAP
	}
	return (prev + next) / 2
}

// Where to put `movedId` so it lands between the given neighbours in `orderedIds`
// (the visible order after the drop, `movedId` included).
export function neighboursAfterDrop(orderedIds: number[], movedId: number): {prevId?: number, nextId?: number} {
	const i = orderedIds.indexOf(movedId)
	if (i < 0) {
		return {}
	}
	return {prevId: orderedIds[i - 1], nextId: orderedIds[i + 1]}
}
