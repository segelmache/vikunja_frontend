import {authLogin, authLogout} from './generated'
import {setToken} from './session'

export async function login(username: string, password: string, totp?: string): Promise<void> {
	const {data} = await authLogin({
		body: {username, password, long_token: true, ...(totp ? {totp_passcode: totp} : {})},
	})
	if (!data.token) {
		throw new Error('Login did not return a token')
	}
	setToken(data.token)
}

export async function logout(): Promise<void> {
	try {
		await authLogout()
	} finally {
		setToken(null)
	}
}
