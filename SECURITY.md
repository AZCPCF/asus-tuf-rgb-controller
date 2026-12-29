# Security

Use GitHub private vulnerability reporting on the project when available. Otherwise request a private reporting channel from the maintainer without disclosing sensitive details publicly. Include affected version, distro, kernel and a minimal safe reproduction using temporary fixtures.

The GUI refuses root. The [pkexec](https://polkit.pages.freedesktop.org/polkit/pkexec.1.html) action requests active-session administrator authentication without a retained grant. A desktop agent handles passwords. The helper is an ordinary root-owned executable, with no setuid bit. Only use packages you trust. Never change sysfs permissions or add passwordless rules.

All callers, including other local processes, can request authorization. The BIOS dialog is a GUI safeguard. The helper independently accepts only typed lighting or firmware requests against fixed sysfs files after rechecking DMI, capabilities and values. The same authorization covers both kinds of operation. Reject unexpected prompts. A successful driver write cannot prove firmware persistence. No password, shell, file path or command text is accepted through the helper protocol.

Profiles are local plaintext. Treat imported JSON as untrusted. Review drafts and any behavior settings before applying. No profile can request a firmware save. The initial version has fixture and packaging tests, with live administrative integration and external security review still outstanding.
