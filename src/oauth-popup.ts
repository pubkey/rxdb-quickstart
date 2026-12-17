/**
 * Minimal OAuth 2.0 implicit-flow login that runs in a popup window
 * so the app tab itself never navigates away.
 *
 * The popup is redirected back to the same page (redirect_uri = current page)
 * with a `state` marker. When the page loads inside the popup,
 * handleOAuthPopupCallback() hands the access token to the app tab via a
 * same-origin BroadcastChannel and closes the popup.
 * BroadcastChannel is used instead of window.opener because identity providers
 * may set Cross-Origin-Opener-Policy, which cuts the popup off from its opener.
 */

const CHANNEL_NAME = 'rxdb-quickstart-oauth';
const STATE_PREFIX = 'rxdb-popup-';

type OAuthResult = { state: string; accessToken: string | null; error: string | null };

export function getRedirectUri(): string {
    return window.location.origin + window.location.pathname;
}

/**
 * Must be called first on page load.
 * Returns true if this window is the OAuth popup; the page must then not boot the app.
 */
export function handleOAuthPopupCallback(): boolean {
    const params = new URLSearchParams(window.location.hash.substring(1));
    const state = params.get('state');
    if (!state || !state.startsWith(STATE_PREFIX)) {
        return false;
    }
    const error = params.get('error');
    const result: OAuthResult = {
        state,
        accessToken: params.get('access_token'),
        error: error ? (params.get('error_description') || error) : null
    };
    const channel = new BroadcastChannel(CHANNEL_NAME);
    channel.postMessage(result);
    channel.close();
    history.replaceState(null, '', window.location.pathname + window.location.search);
    document.body.innerHTML = '<p style="font:16px sans-serif;text-align:center;margin-top:40px">' +
        'Login complete, you can close this window.</p>';
    window.close();
    return true;
}

/**
 * Opens the provider's authorize page in a popup.
 * @param buildAuthUrl gets the `state` value that must be passed to the provider
 */
export function loginWithPopup(buildAuthUrl: (state: string) => string): Promise<string> {
    const state = STATE_PREFIX + Math.random().toString(36).substring(2);
    const width = 500;
    const height = 650;
    const left = window.screenX + (window.outerWidth - width) / 2;
    const top = window.screenY + (window.outerHeight - height) / 2;
    const popup = window.open(
        buildAuthUrl(state),
        'rxdb-oauth',
        `popup=yes,width=${width},height=${height},left=${left},top=${top}`
    );
    if (!popup) {
        return Promise.reject(new Error('The login popup was blocked. Please allow popups for this site.'));
    }
    return new Promise((resolve, reject) => {
        const channel = new BroadcastChannel(CHANNEL_NAME);
        channel.onmessage = (ev: MessageEvent<OAuthResult>) => {
            if (!ev.data || ev.data.state !== state) {
                return;
            }
            channel.close();
            if (ev.data.accessToken) {
                resolve(ev.data.accessToken);
            } else {
                reject(new Error(ev.data.error || 'Login failed'));
            }
        };
    });
}
