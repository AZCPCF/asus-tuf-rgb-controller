# Security

Use GitHub private vulnerability reporting on the project when available. Otherwise request a private reporting channel from the maintainer without disclosing sensitive details publicly. Include affected version, distro, kernel and a minimal safe reproduction using temporary fixtures.

The GUI refuses root. Both [pkexec](https://polkit.pages.freedesktop.org/polkit/pkexec.1.html) actions use administrator authentication by default and deny remote and inactive sessions. Helpers are ordinary root-owned executables without setuid. Never relax sysfs permissions or grant general pkexec access.

- The temporary action runs only /usr/libexec/tuf-lighting. The [PolicyKit rule](packaging/49-tuf-rgb.rules) grants this action without a password only for an active local member of tuf-rgb-lighting, with the expected program and root target. This is account-level access. Any process in that session could change temporary color or brightness, including turning lighting off. Starting with 0.1.4 this includes hardware animations and repeated flashing at Normal speed. The Flash confirmation protects GUI actions only. Other processes in an enrolled session can invoke the temporary helper directly. No other user is enrolled by installation. Check existing group membership before upgrading. No passwords or cached grants are used.
- BIOS saves and every request containing behavior flags use /usr/libexec/tuf-hardware. They require administrator authorization even for group members. The temporary binary rejects these requests before hardware discovery. A profile containing behavior settings therefore still prompts. A successful driver write cannot prove firmware persistence.

Both helpers recheck DMI, capabilities, ranges and command types before opening fixed sysfs attributes. Neither accepts a path or shell command. The BIOS dialog is an additional GUI safeguard. Reject unexpected administrator prompts.

Profiles are local plaintext. Treat imported JSON as untrusted. Review drafts and any behavior settings before applying. No profile can request a firmware save. The initial version has fixture and packaging tests, with live administrative integration and external security review still outstanding.
