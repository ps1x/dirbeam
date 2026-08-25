# Security Policy

## Supported versions

Security fixes are provided for the latest published DirBeam version.

## Reporting a vulnerability

Please use GitHub private vulnerability reporting for `ps1x/dirbeam`. Do not disclose exploitable path traversal, authentication bypass, arbitrary file access, or remote code execution issues in a public issue.

Include reproduction steps, affected platforms, and impact. You should receive an acknowledgement within seven days.

## Deployment guidance

DirBeam serves files over plain HTTP by default. Use it only on trusted networks unless it is protected by HTTPS, a VPN, or an SSH tunnel. PIN and Basic Auth control access but do not encrypt traffic.

Avoid placing secrets in command-line Basic Auth values on shared systems because process arguments and shell history may expose them. Prefer PIN mode or an HTTPS reverse proxy with its own authentication.
