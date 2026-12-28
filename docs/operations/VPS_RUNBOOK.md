# Observatory VPS — provisioning and operations runbook

**Baseline:** 2026-12-28 · **Status:** initial host configured and private web smoke test reported successful by owner; production deployment pending.

This is a public-safe, provider-independent reconstruction of the initial setup, not a secret inventory or a script to run blindly against a live host. See [ADR 0003](../decisions/0003-portable-vps-hosting.md) and the [infrastructure task report](../task_reports/TASK_0.0B_INFRASTRUCTURE_REPORT.md) for decisions and evidence.

## 1. Architecture and provisioned baseline

- Standard KVM Linux VPS, Ubuntu Server 24.04 LTS, two virtual CPUs, approximately 6 GB RAM and 120 GB nominal disk. The owner observed 5.8 GiB RAM and a 117 GiB root filesystem.
- Caddy runs as a host systemd service and serves the static Observatory build; it will be the public HTTPS entry point for future separately deployed applications.
- Docker Engine and Compose plugin are installed for independent services, not a requirement for running the static portfolio.
- No public application ports opened, no domain DNS modified, no production application or database deployed. The current smoke-test configuration binds to loopback only; no independent external exposure probe was performed.

```mermaid
flowchart TD
  G[Reviewed GitHub source] --> CI[Future CI build and verification]
  CI --> R[Future versioned static release]
  R --> C[Caddy host service]
  C --> HTTP[Private smoke test now; public HTTPS after approval]
  C -. future private upstream .-> D[Independent Compose application]
  D -. if justified .-> DB[Private database]
  A[Owner SSH key] --> F[Host firewall and SSH]
  F --> OPS[Administrative operations]
```

Public documents intentionally omit live IPs, hostnames, account identifiers, SSH fingerprints/keys, credentials, console identifiers, provider access details, raw logs, and personal data. Keep those in an owner-controlled secure inventory.

## 2. Initial access and verification

1. Provision a supported base image; keep provider console/recovery access available. Confirm the assigned IP and initial credential from the provider.
2. In the trusted provider console obtain the host public-key fingerprint: `ssh-keygen -lf /etc/ssh/ssh_host_ed25519_key.pub`.
3. Connect with SSH using the assigned account and confirm the fingerprint matches the console before accepting it. Check `whoami`, `cat /etc/os-release`, `nproc`, `free -h`, `df -h /`, `ip -br addr`, and `uptime`. Use the results locally; never post sensitive full terminal output in the public repository.
4. Review login history (`last -Fai`), regular/admin accounts, and existing root authorized-key fingerprints. Unexpected access must be investigated before trusting the host. On this initial VPS the owner observed historical login records predating provision, no root authorized_keys file, and no additional regular/admin accounts. The two older source networks were associated with the provider; retained template history is plausible but **not confirmed**. Ask the provider to confirm clean provisioning and unique host key generation before production. Reimage and re-verify if the provider cannot establish a trustworthy baseline.

## 3. Dedicated administration and SSH hardening

Make a dedicated non-root administrator and give it sudo. Example commands on a new host (replace the illustrative name locally):

```sh
ADMIN_USER=replace-me
adduser "$ADMIN_USER"
usermod -aG sudo "$ADMIN_USER"
id "$ADMIN_USER"
```

On the owner's workstation, create a new passphrase-protected ED25519 key, using a unique filename and not overwriting existing keys. For example, `ssh-keygen -t ed25519 -a 64 -f ~/.ssh/observatory_ed25519 -C observatory-admin`. Install **only the public key** in the new account's `~/.ssh/authorized_keys` (directory mode 700, file mode 600, owned by the account). Use the OS-appropriate SSH client, public-key copy mechanism, and paths; on Windows, use PowerShell and the local user profile. Never place private keys on the VPS, in Git, in CI logs, or in chat.

Test an independent public-key-only connection and `sudo whoami` before changing access policy. Keep both the working session and provider console available until a fresh connection succeeds after each change.

Example config snippet: `/etc/ssh/sshd_config.d/00-observatory.conf`:

```sshconfig
PermitRootLogin no
PubkeyAuthentication yes
PasswordAuthentication no
KbdInteractiveAuthentication no
AuthenticationMethods publickey
PermitEmptyPasswords no
```

Check the distribution's include order and any Match blocks. Run `sudo sshd -t` and `sudo sshd -T` and inspect the effective policy before `sudo systemctl reload ssh`. Open a new admin SSH connection and verify sudo. Also test an SSH attempt with public-key authentication disabled; it should fail rather than request the account password. Check root policy in the effective configuration. Do not disable local console recovery or the sudo password. If a change fails, revert just the new snippet through the already-open privileged session or console, validate, and reload SSH.

## 4. Firewall and operating-system updates

After verifying the actual listening SSH port, install and inspect UFW. On a clean host using the standard SSH port:

```sh
sudo apt update
sudo apt install ufw unattended-upgrades
sudo ufw status verbose
sudo ss -lntup
sudo ufw allow 22/tcp
sudo ufw default deny incoming
sudo ufw default allow outgoing
sudo ufw enable
sudo ufw status verbose
```

Inspect existing rules first; do not reset a nonempty firewall blindly. Confirm fresh administrative SSH access and IPv4/IPv6 rules, with no HTTP/HTTPS rule until deliberate public release. For patching, run `sudo apt update` and review `sudo apt upgrade` (not a release upgrade). Configure `sudo dpkg-reconfigure -plow unattended-upgrades` and verify both periodic package-list refresh and unattended upgrades are enabled in `/etc/apt/apt.conf.d/20auto-upgrades`.

Use an explicit presence check for the reboot marker: `test -f /run/reboot-required && echo "Reboot recommended"`. The file may be empty; do not rely on its contents. Schedule and verify an approved reboot when required. Check `uptime`, `uname -r`, `systemctl --failed`, UFW status and fresh SSH access afterward. Do not configure uncontrolled production reboots.

On the initial image, Postfix failed its integrity check due to missing mail components. It was not required for the portfolio, and no public SMTP listener was observed. The owner was instructed to simulate the purge before removing it; the subsequent unit status was not-found. A stale failed unit was cleared using `systemctl daemon-reload` and `systemctl reset-failed 'postfix@-.service'`. For future hosts, review `apt-get -s purge postfix` and actual dependencies before removing mail packages; do not remove an intentionally used mail service. The final failed-unit check was clear.

## 5. Intrusion protection

SSH key authentication and least privilege remain primary. Additional rate-limiting/ban protection was installed using `sudo apt install fail2ban python3-systemd`. Example local override `/etc/fail2ban/jail.d/observatory.local`:

```ini
[sshd]
enabled = true
backend = systemd
port = ssh
banaction = ufw
maxretry = 5
findtime = 10m
bantime = 1h
```

Validate with `sudo fail2ban-client -t`, enable and restart the service, wait for startup, then check `sudo fail2ban-client ping`, `sudo fail2ban-client status sshd`, and `systemctl status fail2ban`. For a startup error inspect the journal before changing policy: `sudo journalctl -u fail2ban -b --no-pager -n 60`. Ping and journal-backed SSH jail were verified; actual ban/unban firewall enforcement has not yet been tested. The initial IPv6 configuration warning indicated the default auto mode; IPv6-specific enforcement is not certified. Keep console access as recovery if an operator is inadvertently banned.

## 6. Docker Engine and Compose

Use the [official Docker Ubuntu instructions](https://docs.docker.com/engine/install/ubuntu/) for the supported operating system. Inspect and handle any conflicting packages before installation; never remove unrelated runtime services blindly. On Ubuntu 24.04, use the official stable APT channel with a repository-scoped signing key (suite noble):

```sh
sudo apt update
sudo apt install ca-certificates curl
sudo install -d -m 0755 /etc/apt/keyrings
sudo curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
sudo chmod a+r /etc/apt/keyrings/docker.asc

sudo tee /etc/apt/sources.list.d/docker.sources > /dev/null <<REPO
Types: deb
URIs: https://download.docker.com/linux/ubuntu
Suites: noble
Components: stable
Architectures: $(dpkg --print-architecture)
Signed-By: /etc/apt/keyrings/docker.asc
REPO

sudo apt update
sudo apt install docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
sudo systemctl status docker --no-pager
sudo docker version
sudo docker compose version
sudo docker run --rm hello-world
```

The operator reported installation and smoke-test success. No exact version output was retained for this public record. Do not grant deployment automation access to the Docker socket or docker group; it is effectively privileged host access. Use sudo for administration until a separately reviewed least-privilege runtime design exists. Docker's port publishing can bypass UFW; do not publish databases, internal APIs, or administrative ports. Future host-Caddy upstreams must use loopback-bound published ports or appropriately isolated networking; verify actual exposure and Docker firewall behavior before release. See [Docker and firewalls](https://docs.docker.com/engine/network/packet-filtering-firewalls/).

## 7. Caddy and private smoke test

Install the stable package per the [official Caddy instructions](https://caddyserver.com/docs/install) (APT repository signing key and systemd service):

```sh
sudo apt install debian-keyring debian-archive-keyring apt-transport-https curl gnupg
curl -fsSL https://dl.cloudsmith.io/public/caddy/stable/gpg.key \
  | sudo gpg --dearmor -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
curl -fsSL https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt \
  | sudo tee /etc/apt/sources.list.d/caddy-stable.list
sudo chmod a+r /usr/share/keyrings/caddy-stable-archive-keyring.gpg
sudo chmod a+r /etc/apt/sources.list.d/caddy-stable.list
sudo apt update
sudo apt install caddy
caddy version
sudo systemctl status caddy --no-pager
```

Create an illustrative root outside personal home directories, readable but not writable by the Caddy service:

```sh
sudo install -d -m 0755 /srv/observatory/public
printf '%s\n' '<!doctype html><html lang="en"><title>The Observatory</title><h1>The Observatory</h1><p>Infrastructure operational.</p></html>' | sudo tee /srv/observatory/public/index.html > /dev/null
sudo cp -a /etc/caddy/Caddyfile /etc/caddy/Caddyfile.original
```

Illustrative temporary Caddyfile (not a production configuration):

```caddyfile
http://127.0.0.1:8080 {
    bind 127.0.0.1
    root * /srv/observatory/public
    encode zstd gzip
    file_server
}
```

Save as `/etc/caddy/Caddyfile` on a new host only; never overwrite an existing live Caddyfile without review and backup. Validate (`sudo caddy validate --config /etc/caddy/Caddyfile`), reload (`sudo systemctl reload caddy`), then check `curl -i http://127.0.0.1:8080`. Confirm the listening address is loopback with `sudo ss -lntup`. The smoke test is a placeholder, not the actual application.

Use an SSH local port forward from the workstation, supplying the private inventory values and local key path; for example:

```sh
# Replace ADMIN_USER and VPS_HOST with locally stored values.
ssh -N -o ExitOnForwardFailure=yes -i ~/.ssh/observatory_ed25519 -L 8080:127.0.0.1:8080 ADMIN_USER@VPS_HOST
```

Visit `http://127.0.0.1:8080/` locally while the tunnel is open. This does not require opening public web ports or changing DNS. The owner verified the test page using this method.

## 8. Operating checklist and launch gate

- Routine: review `systemctl --failed`, service status, disk/RAM, firewall, failed logins, pending updates, and logs at an appropriate interval; don't publish raw logs.
- APT automatic security updates cover their configured package origins, not necessarily Docker/Caddy third-party repositories. Review and patch those deliberately; obtain and record versions privately, test updates, and plan any required restart.
- Keep backups of approved configuration and future application state, encrypted where appropriate, off-host; rehearse restore. Rebuilding from versioned artifacts is preferred over dependence on an individual VM. Do not claim backups/restores exist yet.
- Never develop directly in the live webroot. CI builds from reviewed source; a future restricted deployment account should transfer immutable release artifacts and verify checksums and expected routes. Deploy/rollback procedure, credential boundaries, TLS, DNS, health checks, and release history must be implemented and tested in the release-hardening milestone. The admin key must never be reused by CI.
- Staging remains private through local forwarding until a reviewed staging exposure is explicitly approved. Before opening 80/443, check production Caddy routing, security headers, firewall/container exposure, public content, valid TLS, monitoring, and owner-approved DNS/rollback. Preserve unrelated DNS records and old hosting until validated cutover; don't decommission anything merely because the new test page works.
- Confirm provider template/host-key provenance, actual Fail2Ban enforcement, and backup/restore/release processes before production. No unverified security certification or uptime claim.

## References

- [Ubuntu OpenSSH server](https://ubuntu.com/server/docs/how-to/security/openssh/)
- [Ubuntu firewall](https://ubuntu.com/server/docs/how-to/security/firewalls/)
- [Ubuntu automatic updates](https://ubuntu.com/server/docs/how-to/software/automatic-updates/)
- [Fail2Ban jail configuration](https://manpages.ubuntu.com/manpages/noble/man5/jail.conf.5.html)
- [Docker Engine on Ubuntu](https://docs.docker.com/engine/install/ubuntu/)
- [Docker port publishing](https://docs.docker.com/engine/network/port-publishing/)
- [Caddy installation](https://caddyserver.com/docs/install)
- [Caddy service operation](https://caddyserver.com/docs/running)
