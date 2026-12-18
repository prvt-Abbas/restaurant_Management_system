output "public_ip" {
  value = aws_instance.devops.public_ip
}

output "ssh_command" {
  value = "ssh -i <your-key.pem> ec2-user@${aws_instance.devops.public_ip}"
}

output "urls" {
  value = {
    app       = "http://${aws_instance.devops.public_ip}:5000"
    jenkins   = "http://${aws_instance.devops.public_ip}:8080"
    sonarqube = "http://${aws_instance.devops.public_ip}:9000"
    grafana   = "http://${aws_instance.devops.public_ip}:3000"
  }
}
