# Job image for Gitea Actions: default runner image + gt CLI + yq.
#
# Base (gitea/runner-images:ubuntu-latest) already ships git, curl, node, bash,
# git-lfs and ssh (it is catthehacker/ubuntu:act-24.04). gt and yq are the
# only things it lacks, so this image adds just those. Workflows running in it
# need no apt-get and no gt/yq download step.
FROM gitea/runner-images:ubuntu-latest

ARG GT_VERSION=main
ARG YQ_VERSION=4.53.6
ARG TARGETARCH=amd64

RUN curl -sSLf -o /tmp/gt.xz \
      https://dl.gitea.com/gitea-cli/${GT_VERSION}/gitea-cli-${GT_VERSION}-linux-${TARGETARCH}.xz \
    && xz -dc /tmp/gt.xz > /usr/local/bin/gt \
    && chmod +x /usr/local/bin/gt \
    && gt --version \
    && curl -sSLf -o /usr/local/bin/yq \
      https://github.com/mikefarah/yq/releases/download/v${YQ_VERSION}/yq_linux_${TARGETARCH} \
    && chmod +x /usr/local/bin/yq \
    && yq --version