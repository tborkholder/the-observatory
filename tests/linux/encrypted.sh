# Synthetic data only. Run in a disposable unprivileged Linux session.
set -euo pipefail
umask 077
[[ $EUID != 0 && $# == 0 ]]
base=$(mktemp -d /tmp/observatory-encryption.XXXXXXXX)
cd "$base"
export HOME="$base" GNUPGHOME="$base/keys"
mkdir keys source restore
mkdir -p source/releases/A/dist
printf 'placeholder\n' > source/releases/A/dist/index.html
chmod 444 source/releases/A/dist/index.html
ln -s releases/A source/current
tar --acls --xattrs --numeric-owner -cpf source.tar -C source .
# Disposable random test key. Real recovery requires separately held credentials.
head -c 48 /dev/urandom | base64 > pass
gpg --version | head -n 1
protect() {
  gpg --batch --no-symkey-cache --pinentry-mode loopback --passphrase-fd 3 "$@" 3<pass
}
protect --symmetric --cipher-algo AES256 --output copy.gpg source.tar
sha256sum copy.gpg > digest
sha256sum -c digest
protect --output restored.tar --decrypt copy.gpg
cmp source.tar restored.tar
tar --acls --xattrs -xpf restored.tar -C restore
cmp source/current/dist/index.html restore/current/dist/index.html
test "$(readlink restore/current)" = releases/A
test "$(stat -c %a restore/current/dist/index.html)" = 444
head -c 80 copy.gpg > damaged.gpg
if protect --output partial.tar --decrypt damaged.gpg 2>/dev/null; then exit 1; fi
echo 'Encrypted synthetic restore, metadata and damage rejection passed'
