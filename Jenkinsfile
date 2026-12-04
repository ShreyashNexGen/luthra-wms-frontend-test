pipeline {
  agent any

  parameters {
    choice(name: 'ENV', choices: ['qa', 'prod'], description: 'Deploy environment')
  }

  environment {
    GITHUB_TOKEN = credentials('github-token') // Jenkins credential ID
    REPO = 'nexgen-ngsmart/luthra-wms-frontend-v1'           // GitHub repo path
    BRANCH = 'develop'                         // Always from develop
    ARTIFACT_NAME = 'angular-build'            // Artifact name in GitHub Actions
    DEPLOY_DIR = 'deploy'                      // Local unpack dir
    REMOTE_USER = 'nwg0kuqdmppw'                     // SSH user for deployment
    QA_HOST = 'luthra-wms-qa.ngsmart.in'                 // QA server
    PROD_HOST = 'ngsmart.in'             // Prod server
    REMOTE_PATH = 'public_html/ruthra.ngsmart.in'              // Web root
  }

  stages {

    stage('Cleanup') {
      steps {
        sh 'rm -rf $DEPLOY_DIR angular-artifact.zip'
      }
    }

    stage('Download Latest GitHub Artifact') {
      steps {
        sh '''
          echo "Fetching latest workflow run for $REPO on branch $BRANCH..."

          export GH_TOKEN=$GITHUB_TOKEN

          RUN_ID=$(gh run list -R "$REPO" --branch "$BRANCH" --limit 1 --json databaseId -q '.[0].databaseId')

          if [ -z "$RUN_ID" ]; then
            echo "❌ No workflow runs found on branch $BRANCH"
            exit 1
          fi

          echo "▶️ Downloading artifact from run ID: $RUN_ID"

          gh run download $RUN_ID -R "$REPO" --name "$ARTIFACT_NAME" --dir "$DEPLOY_DIR"

          echo "✅ Artifact downloaded to $DEPLOY_DIR"
        '''
      }
    }

    stage('Inject Runtime Config') {
      steps {
        script {
          sh """
            echo "creating config path"
            mkdir -p "${env.DEPLOY_DIR}/config"
          """
          def configFile = "src/environments/environment.${params.ENV}.ts"
          def targetPath = "${env.DEPLOY_DIR}/config/runtime-config.json"

          sh """
            echo "Injecting ${params.ENV} config..."
            cp ${configFile} ${targetPath}
          """
        }
      }
    }

    stage('Deploy to Server') {
      steps {
        script {
          def remoteHost = params.ENV == 'qa' ? env.QA_HOST : env.PROD_HOST

          echo "Deploying to ${params.ENV} server: ${remoteHost}"

          sshagent (credentials: ['godaddy-ssh']) {

            // --- Stage 1: Upload ZIP ---
            stage('Upload Build Artifact') {
              sh """
                scp -o StrictHostKeyChecking=no -o UserKnownHostsFile=/dev/null ${DEPLOY_DIR}/angular-artifact.zip ${REMOTE_USER}@${remoteHost}:${REMOTE_PATH}/
              """
            }

            // --- Stage 2: Deploy and Flatten ---
            stage('Unzip and Move Files') {
              sh """
                ssh -o StrictHostKeyChecking=no -o UserKnownHostsFile=/dev/null ${REMOTE_USER}@${remoteHost} \\
                "cd ${REMOTE_PATH} && \\
                echo 'Unzipping artifact...' && \\
                unzip -o angular-artifact.zip && \\
                echo 'Moving browser contents to root...' && \\
                [ -d browser ] && mv -f browser/* . && rm -rf browser || echo 'No browser folder found.'"
              """
            }

            // --- Stage 3: Cleanup ---
            stage('Post-Deployment Cleanup') {
              sh """
                ssh -o StrictHostKeyChecking=no -o UserKnownHostsFile=/dev/null ${REMOTE_USER}@${remoteHost} \\
                "cd ${REMOTE_PATH} && \\
                echo 'Cleaning up deployment files (excluding .htaccess and cgi-bin)...' && \\
                find . -mindepth 1 \\( ! -name '.htaccess' ! -name 'cgi-bin' ! -name '.' \\) -name 'angular-artifact.zip' -exec rm -f {} +"
              """
            }
          }
        }

      }
    }

  }

  post {
    success {
      echo "✅ Deployment to ${params.ENV} successful."
    }
    failure {
      echo "❌ Deployment failed."
    }
  }
}
