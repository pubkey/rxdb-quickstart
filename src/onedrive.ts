import { replicateMicrosoftOneDrive } from 'rxdb/plugins/replication-microsoft-onedrive';
import { createTodoDatabase, TodoDocType } from './shared-database.js';
import { initTodoUI } from './shared-ui.js';
import { handleOAuthPopupCallback, getRedirectUri } from './oauth-popup.js';
import { setupCloudLogin } from './cloud-login.js';
import './style.css';

// set by webpack from the MICROSOFT_CLIENT_ID environment variable
declare var MICROSOFT_CLIENT_ID: string;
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
        clientId: MICROSOFT_CLIENT_ID,
        clientIdEnvVar: 'MICROSOFT_CLIENT_ID',
        buildAuthUrl: state => 'https://login.microsoftonline.com/common/oauth2/v2.0/authorize' +
            '?client_id=' + encodeURIComponent(MICROSOFT_CLIENT_ID) +
            '&redirect_uri=' + encodeURIComponent(getRedirectUri()) +
            '&response_type=token' +
            '&scope=' + encodeURIComponent(SCOPES) +
            '&state=' + encodeURIComponent(state),
        async startReplication(authToken) {
            const replicationState = await replicateMicrosoftOneDrive<TodoDocType>({
                collection: database.todos,
                replicationIdentifier: 'onedrive-todos',
                oneDrive: {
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
