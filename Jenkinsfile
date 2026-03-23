pipeline {
    agent any

    triggers {
        gitlab(
            triggerOnPush: true,
            triggerOnMergeRequest: true,
            branchFilterType: 'NameBasedFilter',
            includeBranchesSpec: 'master',
            secretToken: "${env.GITLAB_WEBHOOK_SECRET}"
        )
    }

    environment {
        DOCKER_HUB_CREDENTIALS = credentials('docker-hub-credentials')
        EC2_HOST = 'J14b107.p.ssafy.io'
        EC2_USER = 'ubuntu'
        BACKEND_IMAGE = 'lacuna25/ttomodachi-backend:latest'
        NGINX_IMAGE = 'lacuna25/ttomodachi-nginx:latest'
    }

    stages {
        stage('Checkout') {
            steps {
                echo 'Checking out code from repository...'
                checkout scm
            }
        }

        stage('Build Backend Image') {
            steps {
                echo 'Building backend Docker image...'
                sh "docker build -t ${BACKEND_IMAGE} -f backend/Dockerfile ./backend"
            }
        }

        stage('Build Nginx Image') {
            steps {
                echo 'Building nginx Docker image...'
                sh "docker build -t ${NGINX_IMAGE} -f nginx/Dockerfile ."
            }
        }
        stage('Push to Docker Hub') {
            steps {
                echo 'Pushing images to Docker Hub...'
                sh 'echo $DOCKER_HUB_CREDENTIALS_PSW | docker login -u $DOCKER_HUB_CREDENTIALS_USR --password-stdin'
                sh "docker push ${BACKEND_IMAGE}"
                sh "docker push ${NGINX_IMAGE}"
            }
        }

        stage('Deploy to EC2') {
            steps {
                echo 'Deploying to EC2...'
                sshagent(credentials: ['ec2-ssh-key']) {
                    sh """
                        scp -o StrictHostKeyChecking=no docker-compose.prod.yml ${EC2_USER}@${EC2_HOST}:~/ttomodachi/docker-compose.prod.yml
                    """
                    sh """
                        ssh -o StrictHostKeyChecking=no ${EC2_USER}@${EC2_HOST} '
                            cd ~/ttomodachi &&
                            docker pull ${BACKEND_IMAGE} &&
                            docker pull ${NGINX_IMAGE} &&
                            docker-compose -f docker-compose.prod.yml down || true &&
                            docker-compose -f docker-compose.prod.yml up -d &&
                            docker-compose -f docker-compose.prod.yml ps
                        '
                    """
                }
            }
        }
    }

    post {
        always {
            sh 'docker logout || true'
        }
        success {
            echo 'Pipeline completed successfully! Application deployed to EC2.'
        }
        failure {
            echo 'Pipeline failed! Check the logs above for details.'
        }
    }
}
