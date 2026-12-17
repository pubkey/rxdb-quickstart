import { getById } from './shared-ui.js';
import { loginWithPopup, getRedirectUri } from './oauth-popup.js';

type CloudLoginOptions = {
    providerName: string;
    buttonId: string;
    /**
     * localStorage key under which the OAuth client id the user typed in is remembered.
     */
    clientIdStorageKey: string;
    buildAuthUrl: (clientId: string, state: string) => string;
    startReplication: (clientId: string, authToken: string) => Promise<void>;
};

// localStorage can be unavailable (private mode, blocked site data), so never let it break the page
function readStored(key: string): string {
    try {
        return localStorage.getItem(key) || '';
    } catch (err) {
        return '';
    }
}
function writeStored(key: string, value: string) {
    try {
        if (value) {
            localStorage.setItem(key, value);
        } else {
            localStorage.removeItem(key);
        }
    } catch (err) { }
}

export function setupCloudLogin(opts: CloudLoginOptions) {
    const $loginBtn = getById<HTMLButtonElement>(opts.buttonId);
    const $clientIdInput = getById<HTMLInputElement>('client-id-input');
    const $status = getById('login-status');
    const setStatus = (text: string, color: string) => {
        $status.textContent = text;
        $status.style.color = color;
    };
    const getClientId = () => $clientIdInput.value.trim();
    const updateButtonState = () => {
        $loginBtn.disabled = !getClientId();
    };

    getById('redirect-uri').textContent = getRedirectUri();

    $clientIdInput.value = readStored(opts.clientIdStorageKey);
    updateButtonState();
    $clientIdInput.oninput = () => {
        writeStored(opts.clientIdStorageKey, getClientId());
        updateButtonState();
    };

    $loginBtn.onclick = async () => {
        const clientId = getClientId();
        if (!clientId) {
            return;
        }
        $loginBtn.disabled = true;
        $clientIdInput.disabled = true;
        setStatus('Waiting for login in the popup window…', '#999');
        try {
            const authToken = await loginWithPopup(state => opts.buildAuthUrl(clientId, state));
            setStatus('Connecting…', '#999');
            await opts.startReplication(clientId, authToken);
            $loginBtn.style.display = 'none';
            setStatus('Connected to ' + opts.providerName, '#4CAF50');
        } catch (err: any) {
            console.error(err);
            $loginBtn.disabled = false;
            $clientIdInput.disabled = false;
            const isRxError = err && typeof err.code === 'string';
            setStatus(
                isRxError
                    ? 'Could not connect to ' + opts.providerName + ' (' + err.code + '), see the console for details.'
                    : (err && err.message ? err.message : String(err)),
                '#b83f45'
            );
        }
    };
}
