pipeline {
  agent any

  environment {
    DH_CREDS       = credentials('dockerhub-creds')
    DOCKERHUB_USER = "${DH_CREDS_USR}"
    IMAGE          = "${DH_CREDS_USR}/vidyasetu-frontend"
    TAG            = "${BUILD_NUMBER}"
  }

  stages {
    stage('Checkout') {
      steps {
        checkout scm
      }
    }

    stage('Docker Build') {
      steps {
        bat "docker build -t %IMAGE%:%TAG% -t %IMAGE%:latest ./frontend"
      }
    }

    stage('Push to Docker Hub') {
      steps {
        bat 'echo %DH_CREDS_PSW%| docker login -u %DH_CREDS_USR% --password-stdin'
        bat 'docker push %IMAGE%:%TAG%'
        bat 'docker push %IMAGE%:latest'
      }
    }

    stage('Deploy') {
      steps {
        bat(script: 'docker compose down', returnStatus: true)
        bat 'docker compose pull'
        bat 'docker compose up -d'
      }
    }

    stage('Health Check') {
      steps {
        bat 'powershell -NoProfile -Command "for ($i=0; $i -lt 15; $i++) { try { $r = Invoke-WebRequest -Uri http://localhost:3000 -UseBasicParsing -TimeoutSec 2; if ($r.StatusCode -eq 200) { exit 0 } } catch {}; Start-Sleep -Seconds 2 }; exit 1"'
      }
    }
  }

  post {
    always {
      bat(script: 'del /f /q image.tar 2>nul', returnStatus: true)
      bat(script: 'docker logout', returnStatus: true)
    }
  }
}