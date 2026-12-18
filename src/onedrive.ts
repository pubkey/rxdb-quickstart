import { replicateMicrosoftOneDrive } from 'rxdb/plugins/replication-microsoft-onedrive';
import { createTodoDatabase, TodoDocType } from './shared-database.js';
import { initTodoUI } from './shared-ui.js';
import { handleOAuthPopupCallback, getRedirectUri } from './oauth-popup.js';
import { setupCloudLogin } from './cloud-login.js';
import './style.css';

const SCOPES = 'Files.ReadWrite';

(async () => {
    // when this page is loaded inside the login popup, only hand over the token
    if (handleOAuthPopupCallback()) {
        return;
    }

    const database = await createTodoDatabase('-onedrive');
    initTodoUI(database);

    setupCloudLogin({
        providerName: 'OneDrive',
        buttonId: 'onedrive-login-btn',
        clientIdStorageKey: 'rxdb-quickstart-microsoft-client-id',
        buildAuthUrl: (clientId, state) => 'https://login.microsoftonline.com/common/oauth2/v2.0/authorize' +
            '?client_id=' + encodeURIComponent(clientId) +
            '&redirect_uri=' + encodeURIComponent(getRedirectUri()) +
            '&response_type=token' +
            '&scope=' + encodeURIComponent(SCOPES) +
            '&state=' + encodeURIComponent(state),
        async startReplication(clientId, authToken) {
            const replicationState = await replicateMicrosoftOneDrive<TodoDocType>({
                collection: database.todos,
                replicationIdentifier: 'onedrive-todos',
                oneDrive: {
                    oauthClientId: clientId,
                    authToken,
                    folderPath: 'rxdb-quickstart/todos'
                },
                pull: {},
                push: {},
                live: true
            });
            replicationState.error$.subscribe((err: any) => {
                console.log('OneDrive replication error:');
                console.dir(err);
            });
        }
    });
})();
