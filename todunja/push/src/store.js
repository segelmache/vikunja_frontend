import {mkdir, readFile, rename, writeFile} from 'node:fs/promises'
import {dirname} from 'node:path'

// One JSON file: the VAPID key pair and, per Vikunja user, the webhook and the subscribed devices.
// Holds secrets, so only the owner may read it.
export async function openStore(file, generateKeys) {
	await mkdir(dirname(file), {recursive: true})

	let data
	try {
		data = JSON.parse(await readFile(file, 'utf8'))
	} catch (e) {
		// Only a missing file is a fresh start. New keys would silently break every subscribed device.
		if (e.code !== 'ENOENT') {
			throw e
		}
	}

	let writing = Promise.resolve()
	const store = {
		data: data ?? {vapid: generateKeys(), users: {}},
		save() {
			const write = async () => {
				await writeFile(`${file}.tmp`, JSON.stringify(store.data, null, '\t'), {mode: 0o600})
				await rename(`${file}.tmp`, file)
			}
			// A failed write must not block later ones.
			writing = writing.then(write, write)
			return writing
		},
	}

	if (!data) {
		await store.save()
	}
	return store
}
