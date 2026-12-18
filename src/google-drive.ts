import { replicateGoogleDrive } from 'rxdb/plugins/replication-google-drive';
import { createTodoDatabase, TodoDocType } from './shared-database.js';
import { initTodoUI } from './shared-ui.js';
import { handleOAuthPopupCallback, getRedirectUri } from './oauth-popup.js';
import { setupCloudLogin } from './cloud-login.js';
import './style.css';

const SCOPES = 'https://www.googleapis.com/auth/drive.file';

(async () => {
    // when this page is loaded inside the login popup, only hand over the token
    if (handleOAuthPopupCallback()) {
        return;
    }

    const database = await createTodoDatabase('-gdrive');
    initTodoUI(database);

    setupCloudLogin({
        providerName: 'Google Drive',
        buttonId: 'google-login-btn',
        clientIdStorageKey: 'rxdb-quickstart-google-client-id',
        buildAuthUrl: (clientId, state) => 'https://accounts.google.com/o/oauth2/v2/auth' +
            '?client_id=' + encodeURIComponent(clientId) +
            '&redirect_uri=' + encodeURIComponent(getRedirectUri()) +
            '&response_type=token' +
            '&scope=' + encodeURIComponent(SCOPES) +
            '&state=' + encodeURIComponent(state),
        async startReplication(clientId, authToken) {
            const replicationState = await replicateGoogleDrive<TodoDocType>({
                collection: database.todos,
                replicationIdentifier: 'google-drive-todos',
                googleDrive: {
                    oauthClientId: clientId,
                    authToken,
                    folderPath: 'rxdb-quickstart/todos'
                },
                pull: {},
                push: {},
                live: true
            });
            replicationState.error$.subscribe((err: any) => {
                console.log('Google Drive replication error:');
                console.dir(err);
            });
        }
    });
})();
