// Verify the session with the central authority; never trust client identity headers.
function createAccessControl({
    authUrl = 'http://auth:3000/auth/verify',
    origin = 'https://wavelength.ktizo.io',
    timeoutMs = 3000,
} = {}) {
    const host = new URL(origin).host;
    return async function authorize(request) {
        const requestOrigin = request.headers.origin;
        if (requestOrigin && requestOrigin !== origin) return false;
        if (!request.headers.cookie) return false;
        try {
            const response = await fetch(authUrl, {
                method: 'GET',
                redirect: 'manual',
                signal: AbortSignal.timeout(timeoutMs),
                headers: {
                    Cookie: request.headers.cookie,
                    'X-Forwarded-Host': host,
                    'X-Forwarded-Proto': 'https',
                    'X-Forwarded-Uri': request.url,
                    'X-Forwarded-Method': request.method || 'GET',
                },
            });
            const allowed = response.status === 200 &&
                response.headers.get('x-auth-status') === 'authenticated';
            await response.body?.cancel();
            return allowed;
        } catch {
            // Timeouts, unavailable auth, and invalid responses must fail closed.
            return false;
        }
    };
}

module.exports = { createAccessControl };
