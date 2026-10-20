# Job image for Gitea Actions: default runner image + tea CLI.
#
# Base (gitea/runner-images:ubuntu-latest) already ships git, curl, node, bash,
# git-lfs and ssh (it is catthehacker/ubuntu:act-24.04). tea is the only thing
# it lacks, so this image adds just that. Workflows running in it need no
# apt-get and no tea download step.
FROM gitea/runner-images:ubuntu-latest

ARG TEA_VERSION=0.16.0
ARG TARGETARCH=amd64

RUN curl -sSLf -o /usr/local/bin/tea \
      https://gitea.com/gitea/tea/releases/download/v${TEA_VERSION}/tea-${TEA_VERSION}-linux-${TARGETARCH} \
    && chmod +x /usr/local/bin/tea \
    && tea --version