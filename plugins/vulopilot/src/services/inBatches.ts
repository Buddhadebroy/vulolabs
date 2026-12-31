/** Requests sent at the same time, so "Select all" on a long list doesn't flood the site. */
const BATCH_SIZE = 5;

/** Runs `task` for every item, a few at a time, and returns the results in order. */
export const inBatches = async <Item, Result>(
	items: Item[],
	// eslint-disable-next-line no-unused-vars
	task: (item: Item) => Promise<Result>
): Promise<Result[]> => {
	const results: Result[] = [];

	for (let start = 0; start < items.length; start += BATCH_SIZE) {
		results.push(...(await Promise.all(items.slice(start, start + BATCH_SIZE).map(task))));
	}

	return results;
};
