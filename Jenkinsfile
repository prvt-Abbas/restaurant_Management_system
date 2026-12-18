pipeline {
    agent any

    environment {
        IMAGE = "restaurant-app:${BUILD_NUMBER}"
        SONAR_HOST_URL = 'http://localhost:9000'
    }

    stages {
        stage('Checkout') {
            steps {
                checkout scm
            }
        }

        stage('SonarQube Analysis') {
            steps {
                withCredentials([string(credentialsId: 'sonar-token', variable: 'SONAR_TOKEN')]) {
                    sh '''
                        docker run --rm --network host \
                          -e SONAR_HOST_URL="$SONAR_HOST_URL" \
                          -e SONAR_TOKEN="$SONAR_TOKEN" \
                          -v "$WORKSPACE:/usr/src" \
                          sonarsource/sonar-scanner-cli \
                          -Dsonar.projectKey=Restaurant-Management-System
                    '''
                }
            }
        }

        stage('Build Docker Image') {
            steps {
                sh 'docker build -t "$IMAGE" -t restaurant-app:latest .'
            }
        }

        stage('Trivy Image Scan') {
            steps {
                sh '''
                    trivy image --severity HIGH,CRITICAL --exit-code 0 \
                      --format table --output trivy-report.txt "$IMAGE"
                    cat trivy-report.txt
                '''
                archiveArtifacts artifacts: 'trivy-report.txt', allowEmptyArchive: true
            }
        }

        stage('Selenium Test') {
            steps {
                withCredentials([
                    string(credentialsId: 'mysql-root-password', variable: 'MYSQL_ROOT_PASSWORD'),
                    string(credentialsId: 'restaurant-db-password', variable: 'DB_PASSWORD')
                ]) {
                    sh '''
                        set -e
                        docker compose -p restaurant_management_system down || true
                        docker compose -p restaurant-test up -d --build
                        for i in $(seq 1 30); do
                          if curl -fs http://localhost:5000/api/health; then break; fi
                          sleep 2
                        done
                        curl -fs http://localhost:5000/api/health
                        docker build -f tests/Dockerfile.selenium -t restaurant-selenium-test .
                        docker run --rm --network host \
                          -e APP_URL=http://localhost:5000 \
                          restaurant-selenium-test
                    '''
                }
            }
            post {
                always {
                    sh 'docker compose -p restaurant-test down -v || true'
                }
            }
        }

        stage('Deploy to Kubernetes') {
            steps {
                withCredentials([
                    string(credentialsId: 'mysql-root-password', variable: 'MYSQL_ROOT_PASSWORD'),
                    string(credentialsId: 'restaurant-db-password', variable: 'DB_PASSWORD')
                ]) {
                    sh '''
                    set -e
                    minikube image load "$IMAGE"
                    kubectl apply -f k8s/namespace.yaml
                    kubectl create secret generic restaurant-secret \
                      --from-literal=mysql-root-password="$MYSQL_ROOT_PASSWORD" \
                      --from-literal=db-password="$DB_PASSWORD" \
                      -n restaurant --dry-run=client -o yaml | kubectl apply -f -
                    kubectl create configmap mysql-init \
                      --from-file=database/schema.sql \
                      -n restaurant --dry-run=client -o yaml | kubectl apply -f -
                    kubectl apply -f k8s/mysql.yaml
                    kubectl rollout status deployment/mysql -n restaurant --timeout=180s
                    kubectl apply -f k8s/app.yaml
                    kubectl set image deployment/restaurant-app \
                      restaurant-app="$IMAGE" -n restaurant
                    kubectl rollout status deployment/restaurant-app \
                      -n restaurant --timeout=180s
                    kubectl apply -f k8s/hpa.yaml
                    '''
                }
            }
        }

        stage('Verify') {
            steps {
                sh '''
                    kubectl get pods,svc,hpa -n restaurant
                    kubectl exec deployment/restaurant-app -n restaurant -- \
                      wget -qO- http://localhost:5000/api/health
                '''
            }
        }
    }

    post {
        success {
            echo 'Pipeline SUCCESS: SonarQube scan, Docker build, Trivy scan, Selenium test and Kubernetes deploy done.'
        }
        failure {
            echo 'Pipeline FAILED: open the first red stage in Console Output. Do not re-run blindly.'
        }
    }
}
