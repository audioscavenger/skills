# Job image for Gitea Actions: default runner image + tea CLI + yq.
#
# Base (gitea/runner-images:ubuntu-latest) already ships git, curl, node, bash,
# git-lfs and ssh (it is catthehacker/ubuntu:act-24.04). tea and yq are the
# only things it lacks, so this image adds just those. Workflows running in it
# need no apt-get and no tea/yq download step.
FROM gitea/runner-images:ubuntu-latest

ARG TEA_VERSION=0.16.0
ARG YQ_VERSION=4.53.6
ARG TARGETARCH=amd64

RUN curl -sSLf -o /usr/local/bin/tea \
      https://gitea.com/gitea/tea/releases/download/v${TEA_VERSION}/tea-${TEA_VERSION}-linux-${TARGETARCH} \
    && chmod +x /usr/local/bin/tea \
    && tea --version \
    && curl -sSLf -o /usr/local/bin/yq \
      https://github.com/mikefarah/yq/releases/download/v${YQ_VERSION}/yq_linux_${TARGETARCH} \
    && chmod +x /usr/local/bin/yq \
    && yq --version