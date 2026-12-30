# Invoked via stdin by the Windows operator. Only the two pinned tool archives
# and the freshly exported tooling and data cross the filesystem boundary.
set -euo pipefail
umask 077
[[ $EUID != 0 && $# == 6 ]]
lab=$(mktemp -d /tmp/observatory.XXXXXXXX)
cd "$lab"
export HOME="$lab" TMPDIR="$lab" XDG_CONFIG_HOME="$lab" XDG_DATA_HOME="$lab"
cp -- "$1/caddy.tar.gz" "$1/node.tar.xz" "$2" .
echo '5b8cb7faf8726a2028ad96a66e54e6e81e8f361bc6175e5d22bbd997cc5177fb  caddy.tar.gz' | sha256sum -c -
echo 'd97f6cf3dcda8aac8401ffc168b0e6b6debb387a10816752e40e4bc88de33fa2  node.tar.xz' | sha256sum -c -
echo "$3  tools.tar" | sha256sum -c -
tar xzf caddy.tar.gz caddy
tar xJf node.tar.xz --strip-components=2 node-v22.24.0-linux-x64/bin/node
tar xf tools.tar
export PATH="$lab:/usr/bin:/bin"
cp -R -P -- "$4" candidate
node --test tests/linux/installation.test.mjs
echo 'Linux transaction tests passed'
node scripts/rehearse.mjs "$lab/candidate" "$5" "$6"
