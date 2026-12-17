import { getById } from './shared-ui.js';
import { loginWithPopup } from './oauth-popup.js';

type CloudLoginOptions = {
    providerName: string;
    buttonId: string;
    /**
     * OAuth client id, injected at build time.
     * Empty when the app was built without one.
     */
    clientId: string;
    clientIdEnvVar: string;
    buildAuthUrl: (state: string) => string;
    startReplication: (authToken: string) => Promise<void>;
};

export function setupCloudLogin(opts: CloudLoginOptions) {
    const $loginBtn = getById<HTMLButtonElement>(opts.buttonId);
    const $status = getById('login-status');
    const setStatus = (text: string, color: string) => {
        $status.textContent = text;
        $status.style.color = color;
    };

    if (!opts.clientId) {
        $loginBtn.disabled = true;
        setStatus(
            'Login is not configured: build the app with the ' + opts.clientIdEnvVar + ' environment variable set.',
            '#b83f45'
        );
        return;
    }

    $loginBtn.onclick = async () => {
        $loginBtn.disabled = true;
        setStatus('Waiting for login in the popup window…', '#999');
        try {
            const authToken = await loginWithPopup(opts.buildAuthUrl);
            setStatus('Connecting…', '#999');
            await opts.startReplication(authToken);
            $loginBtn.style.display = 'none';
            setStatus('Connected to ' + opts.providerName, '#4CAF50');
        } catch (err: any) {
            console.error(err);
            $loginBtn.disabled = false;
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
